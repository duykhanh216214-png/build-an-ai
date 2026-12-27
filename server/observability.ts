import { monitorEventLoopDelay } from "node:perf_hooks";
import { env } from "./config";

export const metrics = {
  http: 0,
  serverErrors: 0,
  authFailures: 0,
  queryFailures: 0,
  saveFailures: 0,
  transactionFailures: 0,
  disconnects: 0,
  joins: 0,
  clientErrors: 0,
  roomFailures: 0,
  rtt: 0,
  rttSamples: 0,
};
const timings: number[] = [];
const lag = monitorEventLoopDelay({ resolution: 20 });
lag.enable();
let cpu = process.cpuUsage(),
  time = process.uptime();
export function timing(ms: number) {
  if (timings.length < 10000) timings.push(ms);
}
export function report(counts: Record<string, number>) {
  const usage = process.cpuUsage(cpu),
    seconds = Math.max(0.001, process.uptime() - time);
  timings.sort((a, b) => a - b);
  const data = {
    ...counts,
    ...metrics,
    seconds: Math.round(seconds),
    httpP95: Math.round(timings[Math.floor(timings.length * 0.95)] || 0),
    rttMean: Math.round(metrics.rtt / Math.max(1, metrics.rttSamples)),
    eventLoopP95: Math.round(lag.percentile(95) / 1e6),
    cpuPercent: Math.round((usage.user + usage.system) / 1e4 / seconds),
    rssMB: Math.round(process.memoryUsage().rss / 1048576),
  };
  const unhealthy =
    metrics.queryFailures ||
    metrics.saveFailures ||
    metrics.serverErrors ||
    metrics.roomFailures ||
    data.eventLoopP95 > 150;
  log(unhealthy ? "warn" : "info", "window", data);
  timings.length = 0;
  for (const k of Object.keys(metrics) as (keyof typeof metrics)[]) metrics[k] = 0;
  cpu = process.cpuUsage();
  time = process.uptime();
  lag.reset();
}
// Only allow fixed event codes and deliberately selected metadata. Never serialize requests or exceptions.
export function log(
  level: "info" | "warn" | "error",
  event: string,
  data: Record<string, number | string> = {},
) {
  const levels = ["info", "warn", "error"];
  if (levels.indexOf(level) < levels.indexOf(env.LOG_LEVEL)) return;
  console.log(
    JSON.stringify({ time: new Date().toISOString(), level, event, env: env.APP_ENV, ...data }),
  );
}
export function code(error: unknown) {
  const v = (error as { code?: string })?.code;
  return typeof v === "string" && /^[A-Z0-9_]{2,24}$/.test(v) ? v : "INTERNAL";
}
