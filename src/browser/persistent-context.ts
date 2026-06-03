import { chromium, type Browser, type BrowserContext } from "playwright";
import type { Logger } from "pino";
import type { BrowserRuntimeConfig, ProfileConfig } from "../types/runtime.js";

export interface BrowserSession {
  readonly browserContext: BrowserContext;
  readonly connectedBrowser: Browser | undefined;
  readonly closeMode: "context" | "disconnect";
}

export async function createBrowserSession(
  profileConfig: ProfileConfig,
  browserConfig: BrowserRuntimeConfig,
  logger: Logger
): Promise<BrowserSession> {
  if (browserConfig.connectionMode === "connect") {
    return connectToExistingBrowserContext(browserConfig, logger);
  }

  return launchPersistentBrowserContext(profileConfig, browserConfig, logger);
}

async function launchPersistentBrowserContext(
  profileConfig: ProfileConfig,
  browserConfig: BrowserRuntimeConfig,
  logger: Logger
): Promise<BrowserSession> {
  logger.info(
    {
      module: "browser",
      stage: "context_creation_started",
      connectionMode: browserConfig.connectionMode,
      profileName: profileConfig.profileName,
      userDataDir: profileConfig.userDataDir,
      headless: browserConfig.headless,
      browserChannel: browserConfig.channel,
      executablePath: browserConfig.executablePath,
      profileDirectory: browserConfig.profileDirectory,
      browserFlagCount: browserConfig.flags.length,
      ignoredDefaultArgCount: browserConfig.ignoredDefaultArgs.length
    },
    "Creating persistent browser context."
  );

  const browserArgs = [...browserConfig.flags];

  if (browserConfig.profileDirectory !== undefined) {
    browserArgs.push(`--profile-directory=${browserConfig.profileDirectory}`);
  }

  const launchOptions: Parameters<
    typeof chromium.launchPersistentContext
  >[1] = {
    headless: browserConfig.headless,
    args: browserArgs
  };

  if (browserConfig.ignoredDefaultArgs.length > 0) {
    launchOptions.ignoreDefaultArgs = [...browserConfig.ignoredDefaultArgs];
  }

  if (browserConfig.executablePath !== undefined) {
    launchOptions.executablePath = browserConfig.executablePath;
  } else if (browserConfig.channel !== "bundled") {
    launchOptions.channel = browserConfig.channel;
  }

  const browserContext = await chromium.launchPersistentContext(
    profileConfig.userDataDir,
    launchOptions
  );

  logger.info(
    {
      module: "browser",
      stage: "context_creation_completed",
      pageCount: browserContext.pages().length
    },
    "Persistent browser context created."
  );

  return {
    browserContext,
    connectedBrowser: undefined,
    closeMode: "context"
  };
}

async function connectToExistingBrowserContext(
  browserConfig: BrowserRuntimeConfig,
  logger: Logger
): Promise<BrowserSession> {
  const cdpUrl = browserConfig.cdpUrl ?? "http://127.0.0.1:9222";

  logger.info(
    {
      module: "browser",
      stage: "browser_connect_started",
      connectionMode: browserConfig.connectionMode,
      cdpUrl
    },
    "Connecting to existing browser over CDP."
  );

  const browser = await chromium.connectOverCDP(cdpUrl);
  const browserContext = browser.contexts()[0];

  if (browserContext === undefined) {
    await browser.close();
    throw new Error("Connected browser did not expose a default context.");
  }

  logger.info(
    {
      module: "browser",
      stage: "browser_connect_completed",
      contextCount: browser.contexts().length,
      pageCount: browserContext.pages().length
    },
    "Connected to existing browser over CDP."
  );

  return {
    browserContext,
    connectedBrowser: browser,
    closeMode: "disconnect"
  };
}

export async function closeBrowserSession(
  browserSession: BrowserSession,
  logger: Logger
): Promise<void> {
  if (browserSession.closeMode === "disconnect") {
    logger.info(
      {
        module: "browser",
        stage: "browser_disconnect_started"
      },
      "Disconnecting from existing browser."
    );

    await browserSession.connectedBrowser?.close();

    logger.info(
      {
        module: "browser",
        stage: "browser_disconnect_completed"
      },
      "Disconnected from existing browser."
    );

    return;
  }

  logger.info(
    {
      module: "browser",
      stage: "context_close_started"
    },
    "Closing persistent browser context."
  );

  await browserSession.browserContext.close();

  logger.info(
    {
      module: "browser",
      stage: "context_close_completed"
    },
    "Persistent browser context closed."
  );
}
