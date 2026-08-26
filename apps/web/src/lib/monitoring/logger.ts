// Minimal structured JSON logger. Sentry adapter is opt-in via SENTRY_DSN.

type Level = "debug" | "info" | "warn" | "error";

interface LogFields {
  [k: string]: unknown;
}

function emit(level: Level, msg: string, fields: LogFields = {}): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...fields,
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
  // Sentry hook (only when explicitly configured). Kept inline to avoid
  // pulling @sentry/nextjs into the bundle unless needed.
  const dsn = process.env.SENTRY_DSN;
  if (dsn && (level === "error" || level === "warn")) {
    try {
      fetch(dsn, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, msg, fields }),
      }).catch(() => {
        /* swallow */
      });
    } catch {
      /* swallow */
    }
  }
}

export const logger = {
  debug: (msg: string, fields?: LogFields) => emit("debug", msg, fields),
  info: (msg: string, fields?: LogFields) => emit("info", msg, fields),
  warn: (msg: string, fields?: LogFields) => emit("warn", msg, fields),
  error: (msg: string, fields?: LogFields) => emit("error", msg, fields),
};