import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Inject,
} from "@nestjs/common";
import { Response } from "express";
import { ZodError } from "zod";
import { Logger } from "nestjs-pino";

interface FormattedError {
  code: string;
  title: string;
  detail: string;
  specific_details: Record<string, unknown>;
  source: { pointer: string };
}

interface PrismaClientKnownRequestError extends Error {
  code: string;
  meta?: { target?: string[] };
}

function isPrismaKnownRequestError(
  error: unknown,
): error is PrismaClientKnownRequestError {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof (error as PrismaClientKnownRequestError).code === "string" &&
    (error as PrismaClientKnownRequestError).code.startsWith("P")
  );
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(@Inject(Logger) private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "internal_error";
    let message = "Internal server error";
    let errors: FormattedError[] = [];

    /**
     * ZOD VALIDATION ERRORS
     */
    if (exception instanceof ZodError) {
      status = HttpStatus.BAD_REQUEST;
      code = "validation_error";
      errors = exception.issues.map((issue) => ({
        code: "invalid",
        title: "Validation Error",
        detail: issue.message,
        specific_details: {
          code: issue.code,
        },
        source: {
          pointer: `/data/attributes/${issue.path.join(".")}`,
        },
      }));
    } else if (exception instanceof HttpException) {
      /**
       * HTTP EXCEPTIONS (Validation, Auth, etc.)
       */
      status = exception.getStatus();
      const body = exception.getResponse() as
        | string
        | { message?: string | string[]; error?: string };

      if (body && typeof body === "object") {
        const rawMessage = body.message ?? "Request failed";
        const rawCode = body.error ?? "http_exception";

        code = this.normalizeCode(rawCode);

        if (Array.isArray(rawMessage)) {
          errors = rawMessage.map((msg) => this.formatValidationError(msg));
        } else {
          message = rawMessage;
        }
      } else {
        message = body ?? "Request failed";
        code = "http_exception";
      }
    } else if (isPrismaKnownRequestError(exception)) {
      /**
       * PRISMA ERRORS (Database)
       */
      const prisma = this.handlePrismaError(exception);
      status = prisma.status;
      code = prisma.code;
      message = prisma.message;

      errors.push(this.formatError(message, code, prisma.pointer));

      this.logger.warn(
        `Prisma error [${exception.code}]: ${exception.message}`,
      );
    } else if (exception instanceof Error) {
      /**
       * UNHANDLED ERRORS
       */
      this.logger.error(
        `Unhandled exception: ${exception.message}`,
        exception.stack,
      );
      message = "Internal server error";
      code = "internal_error";
    } else {
      this.logger.error(`Unknown exception: ${String(exception)}`);
    }

    /**
     * Fallback error
     */
    if (errors.length === 0) {
      errors.push(this.formatError(message, code));
    }

    response.status(status).json({ errors });
  }

  /**
   * Prisma error mapping
   */
  private handlePrismaError(exception: PrismaClientKnownRequestError) {
    switch (exception.code) {
      case "P2002": {
        const target = exception.meta?.target || [];
        const field = target[0] ?? "base";

        return {
          status: HttpStatus.CONFLICT,
          code: "taken",
          message: `The ${field} has already been taken`,
          pointer: `/data/attributes/${field}`,
        };
      }

      case "P2025":
        return {
          status: HttpStatus.NOT_FOUND,
          code: "not_found",
          message: "Record not found",
          pointer: "/data",
        };

      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          code: "database_error",
          message: "Database operation failed",
          pointer: "/data",
        };
    }
  }

  /**
   * Error formatters
   */
  private formatValidationError(msg: string): FormattedError {
    const field = msg.includes(" ")
      ? msg.substring(0, msg.indexOf(" "))
      : "base";

    return {
      code: "invalid",
      title: "Validation Error",
      detail: msg,
      specific_details: {},
      source: {
        pointer: `/data/attributes/${field}`,
      },
    };
  }

  private formatError(
    detail: string,
    code: string,
    pointer = "/data",
  ): FormattedError {
    const normalized = this.normalizeCode(code);

    return {
      code: normalized,
      title: this.humanize(normalized),
      detail,
      specific_details: {},
      source: {
        pointer,
      },
    };
  }

  /**
   * Helpers
   */
  private normalizeCode(code: string) {
    return code.toLowerCase().replace(/\s+/g, "_");
  }

  private humanize(code: string) {
    return code.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  }
}
