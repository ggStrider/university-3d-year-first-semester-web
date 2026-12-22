import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { env } from "./config/env";
import { ZodValidationPipe } from "./common/validation/zod-validation.pipe";

async function bootstrap(): Promise<void> {
  // bufferLogs: усе, що Nest напише до підключення pino, не губиться,
  // а виходить уже в нашому форматі.
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  // без цього onModuleDestroy на Ctrl+C не викличеться
  app.enableShutdownHooks();

  // без цього req.cookies буде undefined, і оновлення токена ніколи не спрацює
  app.use(cookieParser());

  app.useGlobalPipes(new ZodValidationPipe());

  // Дозволяємо запити з dev-сервера Vite.
  // origin має ТОЧНО збігатися з адресою фронтенду, інакше CORS-помилка.
  app.enableCors({ origin: env.WEB_ORIGIN, credentials: true });

  await app.listen(env.PORT);

  app.get(Logger).log(`api-gateway слухає http://localhost:${env.PORT}`, "Bootstrap");
}

void bootstrap();
