import type { BrowserContext, Page } from "playwright";
import type { Logger } from "pino";

export interface PageSession {
  readonly browserContext: BrowserContext;
  readonly page: Page;
  readonly createdNewPage: boolean;
}

export async function createPageSession(
  browserContext: BrowserContext,
  logger: Logger
): Promise<PageSession> {
  const existingPage = browserContext.pages().find((page) => !page.isClosed());
  const page = existingPage ?? (await browserContext.newPage());
  const createdNewPage = existingPage === undefined;

  logger.info(
    {
      module: "context",
      stage: "page_session_created",
      createdNewPage,
      pageCount: browserContext.pages().length
    },
    "Page session is ready."
  );

  return {
    browserContext,
    page,
    createdNewPage
  };
}

