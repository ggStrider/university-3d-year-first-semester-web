import { orderIdParam } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";

export class OrderIdParamDto extends createZodDto(orderIdParam) {}
