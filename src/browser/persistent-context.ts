import { chromium, type BrowserContext } from "playwright";
import type { Logger } from "pino";
import type { BrowserRuntimeConfig, ProfileConfig } from "../types/runtime.js";

export async function createPersistentBrowserContext(
  profileConfig: ProfileConfig,
  browserConfig: BrowserRuntimeConfig,
  logger: Logger
): Promise<BrowserContext> {
  logger.info(
    {
      module: "browser",
      stage: "context_creation_started",
      profileName: profileConfig.profileName,
      userDataDir: profileConfig.userDataDir,
      headless: browserConfig.headless,
      browserChannel: browserConfig.channel,
      browserFlagCount: browserConfig.flags.length
    },
    "Creating persistent browser context."
  );

  const launchOptions: Parameters<
    typeof chromium.launchPersistentContext
  >[1] = {
    headless: browserConfig.headless,
    args: [...browserConfig.flags]
  };

  if (browserConfig.channel !== "bundled") {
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

  return browserContext;
}

export async function closePersistentBrowserContext(
  browserContext: BrowserContext,
  logger: Logger
): Promise<void> {
  logger.info(
    {
      module: "browser",
      stage: "context_close_started"
    },
    "Closing persistent browser context."
  );

  await browserContext.close();

  logger.info(
    {
      module: "browser",
      stage: "context_close_completed"
    },
    "Persistent browser context closed."
  );
}

