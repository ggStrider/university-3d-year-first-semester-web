import type { User } from "@prisma/client";
import type { User as UserDto } from "@eventhub/contracts";

// Рядок Prisma напряму віддавати не можна: разом з ним піде passwordHash
export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
