import type { BrowserContext, Page } from "playwright";
import type { Logger } from "pino";

export interface PageSession {
  readonly browserContext: BrowserContext;
  readonly page: Page;
  readonly createdNewPage: boolean;
}

export interface PageSessionOptions {
  readonly preferNewPage: boolean;
}

export async function createPageSession(
  browserContext: BrowserContext,
  logger: Logger,
  options: PageSessionOptions = { preferNewPage: false }
): Promise<PageSession> {
  const existingPage = options.preferNewPage
    ? undefined
    : browserContext.pages().find((page) => !page.isClosed());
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

export async function closePageSession(
  pageSession: PageSession,
  logger: Logger
): Promise<void> {
  if (!pageSession.createdNewPage || pageSession.page.isClosed()) {
    return;
  }

  logger.info(
    {
      module: "context",
      stage: "page_session_close_started"
    },
    "Closing page session."
  );

  await pageSession.page.close();

  logger.info(
    {
      module: "context",
      stage: "page_session_close_completed"
    },
    "Page session closed."
  );
}
