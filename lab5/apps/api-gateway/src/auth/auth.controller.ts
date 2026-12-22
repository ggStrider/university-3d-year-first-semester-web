import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import type { AuthResponse, User } from "@eventhub/contracts";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { LoginBodyDto, RegisterBodyDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import type { AuthUser } from "./auth.types";
import { CurrentUser } from "./current-user.decorator";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from "./refresh-cookie";
import type { Rotated } from "./token.service";
import { toUserDto } from "./user.mapper";

/**
 * Refresh-токен йде лише в cookie. Віддати його ще й у JSON "для зручності"
 * означає звести нанівець увесь сенс httpOnly.
 */
@Controller("auth")
export class AuthController {
  constructor(private readonly _auth: AuthService) {}

  @Post("register")
  async register(
    @Body() body: RegisterBodyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.respond(res, await this._auth.register(body));
  }

  @Post("login")
  @HttpCode(200)
  async login(
    @Body() body: LoginBodyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.respond(res, await this._auth.login(body));
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const raw = this.readRefreshCookie(req);
    if (!raw) throw new InvalidRefreshToken();

    return this.respond(res, await this._auth.refresh(raw));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this._auth.logout(this.readRefreshCookie(req));
    clearRefreshCookie(res);
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout-all")
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() current: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this._auth.logoutAll(current.id);
    clearRefreshCookie(res);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@CurrentUser() current: AuthUser): Promise<User> {
    return toUserDto(await this._auth.me(current.id));
  }

  private respond(res: Response, result: Rotated): AuthResponse {
    setRefreshCookie(res, result.refreshToken);

    return { accessToken: result.accessToken, user: toUserDto(result.user) };
  }

  private readRefreshCookie(req: Request): string | undefined {
    const value: unknown = req.cookies?.[REFRESH_COOKIE];

    return typeof value === "string" && value ? value : undefined;
  }
}
