import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Role } from "@prisma/client";
import type { AuthUser } from "../../auth/auth.types";
import { Forbidden, Unauthenticated } from "../problem/domain-errors";
import { ROLES_KEY } from "./roles.decorator";

// Другий рівень: чи дозволено вашій ролі. Ставиться ПІСЛЯ JwtAuthGuard
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly _reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    // спершу метод, потім клас
    const required = this._reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    if (!required || required.length === 0) return true;

    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();

    // страховка, якщо guard'и переставлять місцями: не зрозуміли ситуацію - відмовляємо
    if (!req.user) throw new Unauthenticated();
    if (!required.includes(req.user.role)) throw new Forbidden();

    return true;
  }
}
