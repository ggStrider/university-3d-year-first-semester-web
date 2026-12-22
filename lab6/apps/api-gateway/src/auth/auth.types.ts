import type { Request } from "express";
import type { Role } from "@prisma/client";

export interface AuthUser {
  id: string;
  role: Role;
}

export interface AccessPayload {
  sub: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}
