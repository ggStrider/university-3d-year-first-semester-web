import { Injectable } from "@nestjs/common";
import type { ArgumentMetadata, PipeTransform } from "@nestjs/common";
import { RequestValidationFailed } from "../problem/domain-errors";
import { hasZodSchema } from "./zod-dto";

/**
 * Типи TypeScript стираються при компіляції, а дані з мережі приходять уже
 * після неї. Тому перевірка форми — це код, що виконується, а не анотація.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const dto = metadata.metatype;
    if (!hasZodSchema(dto)) return value;

    const result = dto.zodSchema.safeParse(value);
    if (result.success) return result.data;

    throw new RequestValidationFailed(
      result.error.issues.map((i) => ({
        field: i.path.join(".") || "(корінь)",
        code: i.code,
        message: i.message,
      })),
    );
  }
}
