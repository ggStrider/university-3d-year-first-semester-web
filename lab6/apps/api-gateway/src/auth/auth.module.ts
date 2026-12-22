import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { FreshRoleGuard } from "./fresh-role.guard";
import { GoogleClient } from "./google/google.client";
import { GoogleController } from "./google/google.controller";
import { OAuthFlowCookie } from "./google/oauth-flow";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { TokenService } from "./token.service";

@Module({
  // секрет передаємо в кожен виклик sign/verify явно, а не вшиваємо в модуль
  imports: [JwtModule.register({})],
  controllers: [AuthController, GoogleController],
  providers: [
    AuthService,
    TokenService,
    JwtAuthGuard,
    FreshRoleGuard,
    GoogleClient,
    OAuthFlowCookie,
  ],
  // інші модулі (замовлення) вішають guard на свої маршрути
  exports: [JwtAuthGuard, FreshRoleGuard, JwtModule],
})
export class AuthModule {}
