import {
  closeBrowserSession,
  createBrowserSession,
  type BrowserSession
} from "../browser/persistent-context.js";
import { loadRuntimeConfig } from "../config/runtime-config.js";
import {
  closePageSession,
  createPageSession,
  type PageSession
} from "../context/page-session.js";
import { openStartPageAction } from "../actions/open-start-page-action.js";
import { printCurrentUserAction } from "../actions/print-current-user-action.js";
import { verifyProfileAction } from "../actions/verify-profile-action.js";
import { createLogger, serializeError } from "../monitoring/logger.js";
import type { RuntimeExecutionResult } from "../types/runtime-result.js";

export async function runMvpRuntime(
  environmentVariables: NodeJS.ProcessEnv
): Promise<RuntimeExecutionResult> {
  const runtimeConfig = loadRuntimeConfig(environmentVariables);
  const logger = createLogger(runtimeConfig.logging);
  let browserSession: BrowserSession | undefined;
  let pageSession: PageSession | undefined;
  let browserSessionClosed = false;

  const closeBrowserSessionOnce = async (reason: string): Promise<void> => {
    if (browserSession === undefined || browserSessionClosed) {
      return;
    }

    browserSessionClosed = true;

    logger.info(
      {
        module: "runtime",
        stage: "shutdown_started",
        reason
      },
      "Runtime shutdown started."
    );

    if (pageSession !== undefined) {
      await closePageSession(pageSession, logger);
    }

    await closeBrowserSession(browserSession, logger);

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
        executablePath: runtimeConfig.browser.executablePath,
        profileDirectory: runtimeConfig.browser.profileDirectory,
        connectionMode: runtimeConfig.browser.connectionMode,
        cdpUrl: runtimeConfig.browser.cdpUrl,
        startUrl: runtimeConfig.navigation.startUrl,
        keepBrowserAlive: runtimeConfig.runtime.keepBrowserAlive
      },
      "Runtime configuration loaded."
    );

    browserSession = await createBrowserSession(
      runtimeConfig.profile,
      runtimeConfig.browser,
      logger
    );

    pageSession = await createPageSession(
      browserSession.browserContext,
      logger,
      {
        allowNewPage: runtimeConfig.browser.connectionMode !== "connect",
        preferNewPage: false,
        requiredExistingPageHostSuffix:
          runtimeConfig.browser.connectionMode === "connect"
            ? "xiaohongshu.com"
            : undefined
      }
    );
    const verificationResult = await verifyProfileAction(
      pageSession,
      runtimeConfig.profile,
      logger
    );
    const startPageNavigationResult = await openStartPageAction(
      pageSession,
      runtimeConfig.navigation,
      logger
    );
    const currentUserResult = await printCurrentUserAction(pageSession, logger);

    if (runtimeConfig.runtime.keepBrowserAlive) {
      logger.info(
        {
          module: "runtime",
          stage: "keep_alive_started"
        },
        "Browser keep-alive mode is active. Press Enter to shutdown cleanly."
      );

      await waitForKeepAliveRelease(logger);
    }

    return {
      profileVerification: verificationResult,
      startPageNavigation: startPageNavigationResult,
      currentUser: currentUserResult
    };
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
    await closeBrowserSessionOnce("runtime_finished");
  }
}

function waitForKeepAliveRelease(
  logger: ReturnType<typeof createLogger>
): Promise<void> {
  return new Promise((resolve) => {
    let releaseReceived = false;

    const finishKeepAlive = (
      source: "stdin" | "signal",
      signal?: NodeJS.Signals
    ): void => {
      if (releaseReceived) {
        return;
      }

      releaseReceived = true;
      process.off("SIGINT", handleShutdownSignal);
      process.off("SIGTERM", handleShutdownSignal);

      if (process.stdin.isTTY) {
        process.stdin.off("data", handleStdinData);
        process.stdin.pause();
      }

      logger.info(
        {
          module: "runtime",
          stage: "keep_alive_release_received",
          source,
          signal
        },
        "Keep-alive release received."
      );

      resolve();
    };

    const handleShutdownSignal = (signal: NodeJS.Signals): void => {
      finishKeepAlive("signal", signal);
    };

    const handleStdinData = (): void => {
      finishKeepAlive("stdin");
    };

    process.once("SIGINT", handleShutdownSignal);
    process.once("SIGTERM", handleShutdownSignal);

    if (process.stdin.isTTY) {
      process.stdin.resume();
      process.stdin.once("data", handleStdinData);
    }
  });
}
