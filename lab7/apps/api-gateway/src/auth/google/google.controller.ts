import { Controller, Get, HttpCode, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import type { LinkedProviders } from "@eventhub/contracts";
import { OAuthCancelled, OAuthStateMismatch } from "../../common/problem/domain-errors";
import { toProblem } from "../../common/problem/problem";
import { AuthService } from "../auth.service";
import type { AuthUser } from "../auth.types";
import { CurrentUser } from "../current-user.decorator";
import { JwtAuthGuard } from "../jwt-auth.guard";
import { setRefreshCookie } from "../refresh-cookie";
import { TokenService } from "../token.service";
import { GoogleClient } from "./google.client";
import { OAuthFlowCookie } from "./oauth-flow";

/**
 * /auth/google і /callback відкриваються переходом браузера, а не fetch,
 * тому помилки тут - перенаправлення, а не JSON
 */
@Controller("auth")
export class GoogleController {
  constructor(
    private readonly _auth: AuthService,
    private readonly _tokens: TokenService,
    private readonly _google: GoogleClient,
    private readonly _flow: OAuthFlowCookie,
    @InjectPinoLogger(GoogleController.name) private readonly _logger: PinoLogger,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get("providers")
  providers(@CurrentUser() current: AuthUser): Promise<LinkedProviders> {
    return this._auth.providers(current.id);
  }

  @Get("google")
  async start(@Res() res: Response): Promise<void> {
    try {
      this._google.assertConfigured();
      res.redirect(this._google.consentUrl(await this._flow.start(res)));
    } catch (err) {
      this.redirectWithError(res, "/login", err);
    }
  }

  // Перехід браузера не несе заголовка Authorization, тому прив'язування починається
  // звичайним захищеним запитом, а на Google переходить уже фронтенд
  @UseGuards(JwtAuthGuard)
  @Post("google/link")
  @HttpCode(200)
  async link(
    @CurrentUser() current: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ url: string }> {
    this._google.assertConfigured();

    return { url: this._google.consentUrl(await this._flow.start(res, current.id)) };
  }

  @Get("google/callback")
  async callback(
    @Query("code") code: unknown,
    @Query("state") state: unknown,
    @Query("error") error: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const flow = await this._flow.take(req, res);

    try {
      if (!flow || state !== flow.state) throw new OAuthStateMismatch();
      if (error) throw new OAuthCancelled(); // натиснули "Скасувати"
      if (typeof code !== "string" || !code) throw new OAuthStateMismatch();

      const claims = await this._google.finish(code, flow);

      if (flow.linkUserId) {
        await this._auth.linkGoogle(flow.linkUserId, claims);
        res.redirect("/me");
        return;
      }

      const user = await this._auth.loginWithGoogle(claims);
      // далі все як при вході паролем: наша власна пара токенів
      const { refreshToken } = await this._tokens.issuePair(user);
      setRefreshCookie(res, refreshToken);
      res.redirect("/me");
    } catch (err) {
      this.redirectWithError(res, flow?.linkUserId ? "/me" : "/login", err);
    }
  }

  private redirectWithError(res: Response, page: "/login" | "/me", err: unknown): void {
    const problem = toProblem(err);
    if (problem.status >= 500 && problem.type === "about:blank") {
      this._logger.error({ err }, "google sign-in failed");
    }

    const slug = problem.type.replace("/errors/", "");
    res.redirect(`${page}?oauthError=${encodeURIComponent(slug)}`);
  }
}
