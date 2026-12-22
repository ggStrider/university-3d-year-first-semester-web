import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Unauthenticated } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "./auth.types";

/**
 * Роль у токені живе до 15 хвилин. Для кабінетів із правами беремо її з бази,
 * щоб зняття прав діяло одразу. Порядок: JwtAuthGuard, FreshRoleGuard, RolesGuard
 */
@Injectable()
export class FreshRoleGuard implements CanActivate {
  constructor(private readonly _prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!req.user) throw new Unauthenticated();

    const user = await this._prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true },
    });

    if (!user) throw new Unauthenticated();

    req.user = { id: req.user.id, role: user.role };

    return true;
  }
}
