import type { Logger } from "pino";
import type { PageSession } from "../context/page-session.js";
import type { CurrentUserResult } from "../types/current-user.js";

export async function printCurrentUserAction(
  pageSession: PageSession,
  logger: Logger
): Promise<CurrentUserResult> {
  const startedAt = new Date().toISOString();

  logger.info(
    {
      module: "actions",
      action: "print_current_user",
      stage: "started"
    },
    "Current user lookup started."
  );

  const profileUrl = await findCurrentUserProfileUrl(pageSession);

  if (profileUrl === "") {
    const missingResult: CurrentUserResult = {
      profileUrl: "",
      userId: "",
      nickname: "",
      redId: "",
      description: "",
      found: false,
      startedAt,
      completedAt: new Date().toISOString()
    };

    logger.warn(
      {
        module: "actions",
        action: "print_current_user",
        stage: "not_found",
        found: missingResult.found
      },
      "Current user profile link was not found."
    );

    return missingResult;
  }

  await pageSession.page.goto(profileUrl, {
    waitUntil: "domcontentloaded"
  });
  await pageSession.page.waitForSelector(".user-name", {
    timeout: 10_000
  });

  const userDetails = {
    nickname: await readLocatorText(pageSession, ".user-name"),
    redIdText: await readLocatorText(pageSession, ".user-redId"),
    description: await readLocatorText(pageSession, ".user-desc")
  };

  const result: CurrentUserResult = {
    profileUrl: pageSession.page.url(),
    userId: readUserIdFromProfileUrl(pageSession.page.url()),
    nickname: userDetails.nickname,
    redId: normalizeRedId(userDetails.redIdText),
    description: userDetails.description,
    found: userDetails.nickname !== "",
    startedAt,
    completedAt: new Date().toISOString()
  };

  logger.info(
    {
      module: "actions",
      action: "print_current_user",
      stage: "completed",
      found: result.found,
      nickname: result.nickname,
      redId: result.redId,
      description: result.description,
      userId: result.userId,
      profileUrl: result.profileUrl,
      startedAt: result.startedAt,
      completedAt: result.completedAt
    },
    "Current user lookup completed."
  );

  return result;
}

async function findCurrentUserProfileUrl(
  pageSession: PageSession
): Promise<string> {
  const currentUserLink = pageSession.page
    .locator('a[href*="/user/profile/"]')
    .filter({ hasText: /^我$/ })
    .first();

  let href: string | null;

  try {
    href = await currentUserLink.getAttribute("href", {
      timeout: 5_000
    });
  } catch {
    return "";
  }

  if (href === null) {
    return "";
  }

  return new URL(href, pageSession.page.url()).toString();
}

function readUserIdFromProfileUrl(profileUrl: string): string {
  try {
    const url = new URL(profileUrl);
    const pathParts = url.pathname.split("/").filter(Boolean);
    return pathParts[pathParts.length - 1] ?? "";
  } catch {
    return "";
  }
}

function normalizeRedId(redIdText: string): string {
  return redIdText.replace(/^小红书号[:：]\s*/, "").trim();
}

async function readLocatorText(
  pageSession: PageSession,
  selector: string
): Promise<string> {
  const textContent = await pageSession.page.locator(selector).first().textContent();
  return textContent?.replace(/\s+/g, " ").trim() ?? "";
}
