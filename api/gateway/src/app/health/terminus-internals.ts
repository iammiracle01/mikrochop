// Re-exports Terminus internal providers that are not part of the public API.
// These are needed to wire TerminusModule manually — see health.module.ts.
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const { HealthCheckExecutor } = require('@nestjs/terminus/dist/health-check/health-check-executor.service');
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const { DiskUsageLibProvider } = require('@nestjs/terminus/dist/health-indicator/disk/disk-usage-lib.provider');
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const { JsonErrorLogger } = require('@nestjs/terminus/dist/health-check/error-logger/json-error-logger.service');
