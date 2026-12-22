import { Body, Controller, Param, Patch, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import type { User } from "@eventhub/contracts";
import type { AuthUser } from "../auth/auth.types";
import { CurrentUser } from "../auth/current-user.decorator";
import { FreshRoleGuard } from "../auth/fresh-role.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { toUserDto } from "../auth/user.mapper";
import { Roles } from "../common/authz/roles.decorator";
import { RolesGuard } from "../common/authz/roles.guard";
import { ChangeRoleBodyDto, UserIdParamDto } from "./admin.dto";
import { AdminService } from "./admin.service";

@Controller("admin/users")
@UseGuards(JwtAuthGuard, FreshRoleGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly _admin: AdminService) {}

  @Patch(":userId/role")
  async changeRole(
    @CurrentUser() admin: AuthUser,
    @Param() params: UserIdParamDto,
    @Body() body: ChangeRoleBodyDto,
  ): Promise<User> {
    return toUserDto(await this._admin.changeRole(admin, params.userId, body.role));
  }
}
