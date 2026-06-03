import { runMvpRuntime } from "./runtime/runtime.js";
import { createBootstrapLogger, serializeError } from "./monitoring/logger.js";

const bootstrapLogger = createBootstrapLogger();

runMvpRuntime(process.env).catch((error: unknown) => {
  bootstrapLogger.error(
    {
      module: "main",
      stage: "failed",
      error: serializeError(error)
    },
    "Application failed."
  );

  process.exitCode = 1;
});

