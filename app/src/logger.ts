import pino from "pino";
import { otelLogStream } from "./otelLogStream";

export const logger = pino(
  {
    level:
      process.env.LOG_LEVEL ??
      (process.env.NODE_ENV === "test" ? "silent" : "info"),
    base: { service: "app" },
    timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
    formatters: {
      level: (label) => ({ level: label }),
    },
  },
  pino.multistream([{ stream: process.stdout }, { stream: otelLogStream }]),
);