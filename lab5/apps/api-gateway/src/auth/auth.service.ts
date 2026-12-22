import { Injectable } from "@nestjs/common";
import type { OnModuleInit } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { User } from "@prisma/client";
import type { LoginBody, RegisterBody } from "@eventhub/contracts";
import {
  EmailTaken,
  InvalidCredentials,
  Unauthenticated,
} from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import { hashPassword, verifyPassword } from "./password";
import { TokenService } from "./token.service";
import type { Rotated } from "./token.service";

@Injectable()
export class AuthService implements OnModuleInit {
  private _dummyHash: Promise<string> | undefined;

  constructor(
    private readonly _prisma: PrismaService,
    private readonly _tokens: TokenService,
  ) {}

  // Рахуємо при старті, а не при першому вході: інакше перший запит
  // із неіснуючою поштою був би помітно повільнішим за інші
  async onModuleInit(): Promise<void> {
    await this.getDummyHash();
  }

  async register(body: RegisterBody): Promise<Rotated> {
    const passwordHash = await hashPassword(body.password);

    try {
      // Унікальність перевіряє база, а не findUnique перед create: два одночасні запити
      // обидва побачили б "пошти немає" й обидва пішли б створювати
      const user = await this._prisma.user.create({ data: { email: body.email, passwordHash } });

      return { ...(await this._tokens.issuePair(user)), user };
    } catch (err) {
      // P2002 - порушення унікальності
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new EmailTaken();
      }

      throw err;
    }
  }

  async login(body: LoginBody): Promise<Rotated> {
    const user = await this._prisma.user.findUnique({ where: { email: body.email } });

    // Пароль перевіряємо ЗАВЖДИ, навіть якщо користувача немає. Інакше відповідь на
    // неіснуючу пошту приходить за 2 мс, а на справжню за 100 мс, і різниця в часі
    // розкаже те саме, що й різні тексти помилок
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const ok = await verifyPassword(hash, body.password);

    if (!user || !ok) throw new InvalidCredentials();

    return { ...(await this._tokens.issuePair(user)), user };
  }

  refresh(rawToken: string): Promise<Rotated> {
    return this._tokens.rotate(rawToken);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;

    await this._tokens.revokeByRaw(rawToken);
  }

  logoutAll(userId: string): Promise<void> {
    return this._tokens.revokeAllOf(userId);
  }

  async me(userId: string): Promise<User> {
    const user = await this._prisma.user.findUnique({ where: { id: userId } });

    // токен ще дійсний, а користувача вже видалили
    if (!user) throw new Unauthenticated();

    return user;
  }

  private getDummyHash(): Promise<string> {
    // зберігаємо проміс, а не рядок: одночасні виклики не рахують хеш двічі
    this._dummyHash ??= hashPassword("dummy-password-for-timing");

    return this._dummyHash;
  }
}
