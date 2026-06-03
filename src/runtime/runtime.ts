import type { BrowserContext } from "playwright";
import {
  closePersistentBrowserContext,
  createPersistentBrowserContext
} from "../browser/persistent-context.js";
import { loadRuntimeConfig } from "../config/runtime-config.js";
import { createPageSession } from "../context/page-session.js";
import { verifyProfileAction } from "../actions/verify-profile-action.js";
import { createLogger, serializeError } from "../monitoring/logger.js";
import type { ProfileVerificationResult } from "../types/profile-verification.js";

export async function runMvpRuntime(
  environmentVariables: NodeJS.ProcessEnv
): Promise<ProfileVerificationResult> {
  const runtimeConfig = loadRuntimeConfig(environmentVariables);
  const logger = createLogger(runtimeConfig.logging);
  let browserContext: BrowserContext | undefined;
  let browserContextClosed = false;

  const closeBrowserContextOnce = async (reason: string): Promise<void> => {
    if (browserContext === undefined || browserContextClosed) {
      return;
    }

    browserContextClosed = true;

    logger.info(
      {
        module: "runtime",
        stage: "shutdown_started",
        reason
      },
      "Runtime shutdown started."
    );

    await closePersistentBrowserContext(browserContext, logger);

    logger.info(
      {
        module: "runtime",
        stage: "shutdown_completed",
        reason
      },
      "Runtime shutdown completed."
    );
  };

  try {
    logger.info(
      {
        module: "runtime",
        stage: "configuration_loaded",
        profileName: runtimeConfig.profile.profileName,
        userDataDir: runtimeConfig.profile.userDataDir,
        headless: runtimeConfig.browser.headless,
        browserChannel: runtimeConfig.browser.channel,
        keepBrowserAlive: runtimeConfig.runtime.keepBrowserAlive
      },
      "Runtime configuration loaded."
    );

    browserContext = await createPersistentBrowserContext(
      runtimeConfig.profile,
      runtimeConfig.browser,
      logger
    );

    const pageSession = await createPageSession(browserContext, logger);
    const verificationResult = await verifyProfileAction(
      pageSession,
      runtimeConfig.profile,
      logger
    );

    if (runtimeConfig.runtime.keepBrowserAlive) {
      logger.info(
        {
          module: "runtime",
          stage: "keep_alive_started"
        },
        "Browser keep-alive mode is active. Press Ctrl+C to shutdown."
      );

      await waitForShutdownSignal(logger);
    }

    return verificationResult;
  } catch (error) {
    logger.error(
      {
        module: "runtime",
        stage: "failed",
        error: serializeError(error)
      },
      "Runtime failed."
    );

    throw error;
  } finally {
    await closeBrowserContextOnce("runtime_finished");
  }
}

function waitForShutdownSignal(
  logger: ReturnType<typeof createLogger>
): Promise<void> {
  return new Promise((resolve) => {
    const handleShutdownSignal = (signal: NodeJS.Signals): void => {
      process.off("SIGINT", handleShutdownSignal);
      process.off("SIGTERM", handleShutdownSignal);

      logger.info(
        {
          module: "runtime",
          stage: "shutdown_signal_received",
          signal
        },
        "Shutdown signal received."
      );

      resolve();
    };

    process.once("SIGINT", handleShutdownSignal);
    process.once("SIGTERM", handleShutdownSignal);
  });
}
