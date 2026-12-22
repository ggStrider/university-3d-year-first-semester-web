import type { z } from "zod";

export interface ZodDtoClass<S extends z.ZodTypeAny = z.ZodTypeAny> {
  new (): z.infer<S>;
  zodSchema: S;
}

/**
 * Обгортка, яка вішає схему на клас.
 *
 * Глобальний pipe отримує значення, але сам не знає, якою схемою його
 * перевіряти. Nest передає в pipe ТИП параметра (завдяки
 * emitDecoratorMetadata), тож схему кладемо в статичне поле цього класу.
 */
export function createZodDto<S extends z.ZodTypeAny>(schema: S): ZodDtoClass<S> {
  class Dto {
    static zodSchema = schema;
  }

  return Dto as unknown as ZodDtoClass<S>;
}

export function hasZodSchema(metatype: unknown): metatype is ZodDtoClass {
  return typeof metatype === "function" && "zodSchema" in metatype;
}
