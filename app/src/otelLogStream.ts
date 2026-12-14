import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import { Writable } from "node:stream";

const SEVERITY: Record<string, SeverityNumber> = {
  trace: SeverityNumber.TRACE,
  debug: SeverityNumber.DEBUG,
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
  fatal: SeverityNumber.FATAL,
};

export const otelLogStream = new Writable({
  write(chunk, _encoding, callback) {
    try {
      const line = chunk.toString().trim();
      const record = JSON.parse(line) as { level?: string };
      const level = String(record.level ?? "info");
      logs.getLogger("app").emit({
        severityNumber: SEVERITY[level] ?? SeverityNumber.INFO,
        severityText: level.toUpperCase(),
        body: line,
      });
    } catch {
      // Catch para evitar que errores detengan el flujo de logs. En caso de error se ignora la línea.
    }
    callback();
  },
});