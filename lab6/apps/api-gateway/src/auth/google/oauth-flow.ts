import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request, Response } from "express";
import { env } from "../../config/env";

const FLOW_COOKIE = "oauthFlow";
const FLOW_TTL_SECONDS = 10 * 60;

export interface OAuthFlow {
  state: string; // захист від login CSRF
  verifier: string; // PKCE: секрет, що лишається в нас
  nonce: string; // захист від повторного використання id_token
  linkUserId?: string; // є лише коли користувач прив'язує Google до свого акаунта
}

// лише криптографічний генератор: Math.random передбачуваний
function random(): string {
  return randomBytes(32).toString("base64url");
}

export function challengeOf(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

const options = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  // саме lax: повернення з Google - перехід з чужого сайту, і strict-cookie браузер не надішле
  sameSite: "lax",
  path: "/auth",
} as const;

/**
 * Дані потоку живуть у cookie. Вона підписана: інакше хто завгодно вписав би туди
 * чужий linkUserId і прив'язав свій Google до чужого акаунта.
 */
@Injectable()
export class OAuthFlowCookie {
  // окремий ключ: цей підпис не має проходити як access-токен, і навпаки
  private readonly _secret = `${env.JWT_ACCESS_SECRET}:oauth-flow`;

  constructor(private readonly _jwt: JwtService) {}

  async start(res: Response, linkUserId?: string): Promise<OAuthFlow> {
    const flow: OAuthFlow = {
      state: random(),
      verifier: random(),
      nonce: random(),
      ...(linkUserId ? { linkUserId } : {}),
    };

    const value = await this._jwt.signAsync(
      { ...flow },
      { secret: this._secret, algorithm: "HS256", expiresIn: FLOW_TTL_SECONDS },
    );

    res.cookie(FLOW_COOKIE, value, { ...options, maxAge: FLOW_TTL_SECONDS * 1000 });

    return flow;
  }

  // Читаємо й одразу стираємо: потік одноразовий
  async take(req: Request, res: Response): Promise<OAuthFlow | undefined> {
    const value: unknown = req.cookies?.[FLOW_COOKIE];
    res.clearCookie(FLOW_COOKIE, options);

    if (typeof value !== "string") return undefined;

    try {
      return await this._jwt.verifyAsync<OAuthFlow>(value, {
        secret: this._secret,
        algorithms: ["HS256"],
      });
    } catch {
      return undefined;
    }
  }
}
