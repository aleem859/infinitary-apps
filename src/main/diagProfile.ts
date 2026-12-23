import { writeFileSync } from "node:fs";
import { Session } from "node:inspector";

// Diagnostic only (a tmp branch): a sampling profile of the main thread from
// the first module the main entry loads, written when the journey asks.
const out = process.env.INFINITARY_DIAG_PROFILE;
if (out) {
  const session = new Session();
  session.connect();
  const wallAtStart = Date.now();
  const monoAtStart = Number(process.hrtime.bigint() / 1000n);
  session.post("Profiler.enable");
  session.post("Profiler.setSamplingInterval", { interval: 250 });
  session.post("Profiler.start");
  (globalThis as Record<string, unknown>).__infDiagStop = () =>
    new Promise<string>((resolve, reject) => {
      session.post("Profiler.stop", (error, result) => {
        if (error) return reject(error);
        writeFileSync(
          out,
          JSON.stringify({ wallAtStart, monoAtStart, profile: (result as { profile: unknown }).profile }),
        );
        resolve(out);
      });
    });
}
