import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { TokenService } from "./token.service";

@Module({
  // секрет передаємо в кожен виклик sign/verify явно, а не вшиваємо в модуль
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, TokenService, JwtAuthGuard],
  // інші модулі (замовлення) вішають guard на свої маршрути
  exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
