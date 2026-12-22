import { Injectable } from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import type { TokenPayload } from "google-auth-library";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import {
  OAuthExchangeFailed,
  OAuthNotConfigured,
  OAuthStateMismatch,
} from "../../common/problem/domain-errors";
import { env } from "../../config/env";
import { challengeOf } from "./oauth-flow";
import type { OAuthFlow } from "./oauth-flow";

@Injectable()
export class GoogleClient {
  constructor(@InjectPinoLogger(GoogleClient.name) private readonly _logger: PinoLogger) {}

  assertConfigured(): void {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw new OAuthNotConfigured();
  }

  consentUrl(flow: OAuthFlow): string {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");

    url.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      response_type: "code",
      // openid перетворює OAuth на OpenID Connect: Google видасть id_token
      scope: "openid email profile",
      state: flow.state,
      nonce: flow.nonce,
      code_challenge: challengeOf(flow.verifier),
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();

    return url.toString();
  }

  // Обмін коду на id_token і його перевірка. Токени Google ніде не зберігаємо
  async finish(code: string, flow: OAuthFlow): Promise<TokenPayload> {
    const client = new OAuth2Client({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      redirectUri: env.GOOGLE_REDIRECT_URI,
    });

    let claims: TokenPayload | undefined;

    try {
      const { tokens } = await client.getToken({ code, codeVerifier: flow.verifier });
      if (!tokens.id_token) throw new Error("no id_token");

      // перевіряє підпис, iss і exp. audience обов'язково: інакше підійде токен, виданий іншому сайту
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: env.GOOGLE_CLIENT_ID,
      });
      claims = ticket.getPayload();
    } catch (err) {
      // сам об'єкт помилки не логуємо: у ньому запит із client_secret
      this._logger.warn({ reason: (err as Error).message }, "google code exchange failed");
      throw new OAuthExchangeFailed();
    }

    // про nonce бібліотека не знає, перевіряємо самі
    if (!claims || claims.nonce !== flow.nonce) throw new OAuthStateMismatch();

    return claims;
  }
}
