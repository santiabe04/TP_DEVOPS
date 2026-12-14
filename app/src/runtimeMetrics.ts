import { metrics } from "@opentelemetry/api";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

export function registerRuntimeMetrics(): void {
  const meter = metrics.getMeter("app");

  let lastCpu = process.cpuUsage();
  let lastTime = process.hrtime.bigint();
  meter
    .createObservableGauge("process.cpu.utilization", {
      unit: "1",
      description: "Uso de CPU del proceso (1 = un núcleo completo)",
    })
    .addCallback((result) => {
      const now = process.hrtime.bigint();
      const diff = process.cpuUsage(lastCpu);
      const elapsedMicros = Number(now - lastTime) / 1e3;
      if (elapsedMicros > 0) result.observe((diff.user + diff.system) / elapsedMicros);
      lastCpu = process.cpuUsage();
      lastTime = now;
    });

  meter
    .createObservableGauge("process.memory.rss", {
      unit: "By",
      description: "Memoria residente del proceso",
    })
    .addCallback((result) => result.observe(process.memoryUsage.rss()));
  meter
    .createObservableGauge("process.memory.heap_used", {
      unit: "By",
      description: "Heap de V8 en uso",
    })
    .addCallback((result) => result.observe(process.memoryUsage().heapUsed));

  let lastElu = performance.eventLoopUtilization();
  meter
    .createObservableGauge("nodejs.eventloop.utilization", {
      unit: "1",
      description: "Fracción de tiempo que el event loop estuvo ocupado",
    })
    .addCallback((result) => {
      const current = performance.eventLoopUtilization();
      result.observe(performance.eventLoopUtilization(current, lastElu).utilization);
      lastElu = current;
    });

  const delay = monitorEventLoopDelay({ resolution: 20 });
  delay.enable();
  meter
    .createObservableGauge("nodejs.eventloop.delay.p99", {
      unit: "s",
      description: "Retraso p99 del event loop",
    })
    .addCallback((result) => {
      result.observe(delay.percentile(99) / 1e9);
      delay.reset();
    });
}