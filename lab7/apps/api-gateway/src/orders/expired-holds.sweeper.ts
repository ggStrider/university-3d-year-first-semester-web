import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { env } from "../config/env";
import { OrdersRepository } from "./orders.repository";

@Injectable()
export class ExpiredHoldsSweeper {
  constructor(
    private readonly _repo: OrdersRepository,
    @InjectPinoLogger(ExpiredHoldsSweeper.name) private readonly _logger: PinoLogger,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: "expired-holds" })
  async sweep(): Promise<void> {
    if (!env.SWEEPER_ENABLED) return;

    const started = Date.now();
    // БЕЗ try/catch помилка з фонового завдання просто зникне, і ніхто не дізнається
    try {
      const expired = await this._repo.sweepExpired(env.SWEEPER_BATCH);
      if (expired === 0) return;

      this._logger.info(
        { expired, ms: Date.now() - started },
        "прибрано протермінованих замовлень",
      );
    } catch (err) {
      this._logger.error({ err }, "прибиральник резервів упав");
    }
  }
}
