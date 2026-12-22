import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";
import type { AuthUser } from "../auth/auth.types";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { OrderIdParamDto } from "./orders.dto";
import { OrdersService } from "./orders.service";

@UseGuards(JwtAuthGuard)
@Controller("orders")
export class OrdersController {
  constructor(private readonly _orders: OrdersService) {}

  @Get()
  list(@CurrentUser() current: AuthUser): Promise<Order[]> {
    return this._orders.listOf(current.id);
  }

  @Get(":orderId")
  getOne(@CurrentUser() current: AuthUser, @Param() params: OrderIdParamDto): Promise<Order> {
    return this._orders.getOf(current.id, params.orderId);
  }
}
