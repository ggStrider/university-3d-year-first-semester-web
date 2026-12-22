import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import { idempotencyKey } from "@eventhub/contracts";
import type { Order } from "@eventhub/contracts";
import type { Response } from "express";
import type { AuthUser } from "../auth/auth.types";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateOrderBodyDto, OrderIdParamDto } from "./orders.dto";
import { OrdersService } from "./orders.service";

// Ролей тут немає: купувати квитки може будь-хто, хто увійшов
@UseGuards(JwtAuthGuard)
@Controller("orders")
export class OrdersController {
  constructor(private readonly _orders: OrdersService) {}

  @Get()
  list(@CurrentUser() current: AuthUser): Promise<Order[]> {
    return this._orders.listOf(current.id);
  }

  @Post()
  async create(
    @CurrentUser() current: AuthUser,
    @Body() body: CreateOrderBodyDto,
    @Headers("idempotency-key") rawKey: string | undefined,
    // без passthrough Nest перестане сам серіалізувати відповідь
    @Res({ passthrough: true }) res: Response,
  ): Promise<Order> {
    // некоректний ключ ігноруємо: ідемпотентність - послуга клієнту, а не умова роботи
    const parsed = idempotencyKey.safeParse(rawKey);
    const { order, replayed } = await this._orders.create(
      current.id,
      body,
      parsed.success ? parsed.data : undefined,
    );

    res.status(replayed ? 200 : 201);
    return order;
  }

  @Get(":orderId")
  getOne(@CurrentUser() current: AuthUser, @Param() params: OrderIdParamDto): Promise<Order> {
    return this._orders.getOf(current.id, params.orderId);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@CurrentUser() current: AuthUser, @Param() params: OrderIdParamDto): Promise<Order> {
    return this._orders.cancel(current.id, params.orderId);
  }
}
