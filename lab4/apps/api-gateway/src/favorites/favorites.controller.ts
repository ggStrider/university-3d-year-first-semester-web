import { Controller, Delete, Get, HttpCode, Param, Put } from "@nestjs/common";
import { EventIdParamDto } from "../catalog/catalog.dto";
import { FavoritesService } from "./favorites.service";

@Controller("favorites")
export class FavoritesController {
  constructor(private readonly _favorites: FavoritesService) {}

  @Get()
  list(): { eventIds: string[] } {
    return { eventIds: this._favorites.list() };
  }

  @Put(":eventId")
  @HttpCode(204)
  add(@Param() params: EventIdParamDto): Promise<void> {
    return this._favorites.add(params.eventId);
  }

  @Delete(":eventId")
  @HttpCode(204)
  remove(@Param() params: EventIdParamDto): void {
    this._favorites.remove(params.eventId);
  }
}
