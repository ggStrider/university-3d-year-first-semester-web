import { Module } from "@nestjs/common";
import { CatalogController } from "./catalog.controller";
import { CatalogService } from "./catalog.service";
import { EventRepository } from "./event.repository";
import { SeatRepository } from "./seat.repository";

@Module({
  controllers: [CatalogController],
  providers: [CatalogService, EventRepository, SeatRepository],
  // EventRepository тут НЕ експортується. Інші модулі ходять у каталог через
  // сервіс, а не в його дані напряму. Зараз це лише домовленість, а коли
  // каталог стане окремим сервісом — мережева межа.
  exports: [CatalogService],
})
export class CatalogModule {}
