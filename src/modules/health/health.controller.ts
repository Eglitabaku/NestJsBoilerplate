import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiOkResponse } from "@nestjs/swagger";
import {
  HealthCheck,
  HealthCheckService,
  HealthCheckResult,
} from "@nestjs/terminus";
import { PrismaHealthIndicator } from "./prisma.health";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
  ) {}

  @Get()
  @ApiOperation({ summary: "Overall health check" })
  @ApiOkResponse({ description: "Health check passed" })
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([() => this.prismaHealth.isHealthy("database")]);
  }

  @Get("liveness")
  @ApiOperation({ summary: "Liveness probe - checks if the app is running" })
  @ApiOkResponse({ description: "Application is alive" })
  liveness() {
    return { status: "ok" };
  }

  @Get("readiness")
  @ApiOperation({
    summary: "Readiness probe - checks if the app can accept traffic",
  })
  @ApiOkResponse({ description: "Application is ready" })
  @HealthCheck()
  readiness(): Promise<HealthCheckResult> {
    return this.health.check([() => this.prismaHealth.isHealthy("database")]);
  }
}
