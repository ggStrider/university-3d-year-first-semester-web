import { Catch } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import type { Request, Response } from "express";
import { toProblem } from "./problem";

@Catch()
export class ProblemFilter implements ExceptionFilter {
  constructor(
    @InjectPinoLogger(ProblemFilter.name) private readonly logger: PinoLogger,
  ) {}

  catch(err: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const problem = toProblem(err);

    // 4xx — очікувана поведінка: користувач надіслав дурницю, система
    // коректно відмовила. Якщо писати їх як error, справжні аварії
    // потонуть у шумі.
    if (problem.status >= 500) {
      this.logger.error({ err, url: request.url }, "unhandled error");
    } else {
      this.logger.debug({ type: problem.type, url: request.url }, "request rejected");
    }

    ctx
      .getResponse<Response>()
      .status(problem.status)
      .type("application/problem+json")
      .json({ ...problem, instance: request.originalUrl });
  }
}
