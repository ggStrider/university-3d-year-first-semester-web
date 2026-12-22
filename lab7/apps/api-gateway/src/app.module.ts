import { randomUUID } from "node:crypto";
import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { LoggerModule } from "nestjs-pino";
import { env } from "./config/env";
import { ProblemFilter } from "./common/problem/problem.filter";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { CatalogModule } from "./catalog/catalog.module";
import { FavoritesModule } from "./favorites/favorites.module";
import { HealthModule } from "./health/health.module";
import { OrdersModule } from "./orders/orders.module";
import { OrganizerModule } from "./organizer/organizer.module";
import { PrismaModule } from "./prisma/prisma.module";

/**
 * Кореневий модуль: збирає модулі функціональності й наскрізні провайдери
 * (логер, фільтр помилок).
 */
@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.LOG_LEVEL,

        // Наскрізний ідентифікатор запиту. Якщо клієнт або проксі перед нами
        // вже прислали свій — беремо його, і трасування не рветься на межі
        // сервісів. Повертаємо клієнту назад: користувач зі скріншотом
        // помилки приносить ключ до точного місця в логах.
        genReqId: (req, res) => {
          const incoming = req.headers["x-request-id"];
          const id = typeof incoming === "string" && incoming ? incoming : randomUUID();
          res.setHeader("x-request-id", id);

          return id;
        },

        // Без цього кожен рядок логу, написаний під час запиту, тягне за собою весь req,
        // і "refresh token reuse detected" перестає вміщатись в один рядок
        quietReqLogger: true,

        // Лог живе довше за інцидент, тому секрети в нього не потрапляють НІКОЛИ.
        // У тижні 8 сюди додадуться платіжні дані.
        serializers: {
          // у callback від Google в адресі одноразовий code, його в лог не пишемо
          req: (req: { url: string; query?: unknown }) =>
            req.url.startsWith("/auth/google/callback")
              ? { ...req, url: "/auth/google/callback", query: undefined }
              : req,
        },

        redact: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"],

        // pino-pretty — інструмент розробника. У продакшні в stdout має йти
        // JSON: його читає збирач логів, а не людина.
        transport:
          env.NODE_ENV === "development"
            ? { target: "pino-pretty", options: { singleLine: true } }
            : undefined,
      },
    }),
    // forRoot один раз на весь застосунок, а не в модулі замовлень
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    CatalogModule,
    FavoritesModule,
    HealthModule,
    OrdersModule,
    OrganizerModule,
    AdminModule,
  ],
  providers: [
    // APP_FILTER, а не app.useGlobalFilters(new ...): фільтру потрібен логер,
    // а об'єкт, створений через new, лежить поза DI, і впровадити в нього
    // нічого не можна.
    { provide: APP_FILTER, useClass: ProblemFilter },
  ],
})
export class AppModule {}
