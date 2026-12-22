import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Role, User } from "@prisma/client";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import type { AuthUser } from "../auth/auth.types";
import { OwnRoleChange, UserNotFound } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(
    private readonly _prisma: PrismaService,
    @InjectPinoLogger(AdminService.name) private readonly _logger: PinoLogger,
  ) {}

  async changeRole(admin: AuthUser, userId: string, role: Role): Promise<User> {
    // інакше останній адміністратор може сам себе розжалувати
    if (admin.id === userId) throw new OwnRoleChange();

    try {
      const user = await this._prisma.user.update({ where: { id: userId }, data: { role } });
      this._logger.info({ adminId: admin.id, userId, role }, "role changed");

      return user;
    } catch (err) {
      // P2025 - немає що оновлювати
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
        throw new UserNotFound(userId);
      }

      throw err;
    }
  }
}
