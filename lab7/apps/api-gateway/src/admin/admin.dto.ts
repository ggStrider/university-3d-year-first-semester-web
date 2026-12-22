import { changeRoleBody, userIdParam } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";

export class UserIdParamDto extends createZodDto(userIdParam) {}
export class ChangeRoleBodyDto extends createZodDto(changeRoleBody) {}
