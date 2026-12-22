import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { RefreshToken, User } from "@prisma/client";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { env } from "../config/env";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { AccessPayload } from "./auth.types";

const DAY_MS = 86_400_000;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface Rotated extends TokenPair {
  user: User;
}

// Refresh-токен - 256 випадкових бітів, перебирати його безглуздо,
// тому тут вистачає швидкого хешу. Для паролів так не можна (див. password.ts)
function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

@Injectable()
export class TokenService {
  constructor(
    private readonly _prisma: PrismaService,
    private readonly _jwt: JwtService,
    @InjectPinoLogger(TokenService.name) private readonly _logger: PinoLogger,
  ) {}

  // familyId порожній - це новий вхід, і починається новий ланцюжок
  async issuePair(user: User, familyId: string = randomUUID()): Promise<TokenPair> {
    const payload: AccessPayload = { sub: user.id, role: user.role };

    // У payload лише id і роль: вміст JWT читає будь-хто, підпис захищає від зміни, не від читання
    const accessToken = await this._jwt.signAsync(payload, {
      secret: env.JWT_ACCESS_SECRET,
      algorithm: "HS256",
      expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    });

    // Не JWT: нести всередині нічого, сервер однаково шукає його в базі
    const refreshToken = randomBytes(32).toString("base64url");

    await this._prisma.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * DAY_MS),
      },
    });

    return { accessToken, refreshToken };
  }

  async rotate(raw: string): Promise<Rotated> {
    const token = await this._prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(raw) },
      include: { user: true },
    });

    if (!token || token.revokedAt || token.expiresAt < new Date()) throw new InvalidRefreshToken();

    // Токен уже обміняли, а його пред'явили знову. При чесній роботі так не буває.
    // Хто з двох власник - невідомо, тому відкликаємо весь ланцюжок
    if (token.usedAt) {
      await this.onReuse(token);
      throw new InvalidRefreshToken();
    }

    // Умова usedAt: null робить позначку атомарною. Між перевіркою вище і записом
    // міг вклинитись інший запит із тим самим токеном: один отримає count = 1, другий - 0
    const { count } = await this._prisma.refreshToken.updateMany({
      where: { id: token.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (count === 0) {
      await this.onReuse(token);
      throw new InvalidRefreshToken();
    }

    return { ...(await this.issuePair(token.user, token.familyId)), user: token.user };
  }

  // Вихід з цього пристрою. Невідомий токен - не помилка, просто нічого відкликати
  async revokeByRaw(raw: string): Promise<void> {
    const token = await this._prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(raw) },
      select: { familyId: true },
    });

    if (!token) return;

    await this.revokeFamily(token.familyId);
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this._prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // Вихід з усіх пристроїв
  async revokeAllOf(userId: string): Promise<void> {
    await this._prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async onReuse(token: RefreshToken): Promise<void> {
    await this.revokeFamily(token.familyId);
    this._logger.warn({ familyId: token.familyId }, "refresh token reuse detected");
  }
}
