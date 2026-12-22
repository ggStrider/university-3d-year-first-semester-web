import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { env } from "../config/env";
import { Unauthenticated } from "../common/problem/domain-errors";
import type { AccessPayload, AuthenticatedRequest } from "./auth.types";

/**
 * Звернення до бази немає: перевіряється лише підпис і термін дії.
 * Це і є перевага JWT. І його ціна: змінили роль у базі, а токен про це
 * не знає ще до 15 хвилин.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly _jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();

    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new Unauthenticated();

    try {
      const payload = await this._jwt.verifyAsync<AccessPayload>(header.slice(7), {
        secret: env.JWT_ACCESS_SECRET,
        // алгоритм прибитий цвяхом: токен не вибирає, чим його перевіряти
        algorithms: ["HS256"],
      });

      req.user = { id: payload.sub, role: payload.role };
      return true;
    } catch {
      // Протермінований, підроблений, пошкоджений - клієнту однаково.
      // Деталі допомагають лише тому, хто підбирає токен
      throw new Unauthenticated();
    }
  }
}
