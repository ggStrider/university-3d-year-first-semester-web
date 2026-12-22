import { Role } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types";

// undefined - без обмеження (адміністратор), об'єкт - лише події цього організатора
export type OwnerScope = { organizerId: string } | undefined;

export function scopeFor(user: AuthUser): OwnerScope {
  return user.role === Role.ADMIN ? undefined : { organizerId: user.id };
}
