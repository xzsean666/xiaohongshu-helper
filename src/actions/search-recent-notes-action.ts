import type { Logger } from "pino";
import type { Locator } from "playwright";
import type { PageSession } from "../context/page-session.js";
import type {
  SearchRecentNote,
  SearchRecentNotesInput,
  SearchRecentNotesResult
} from "../types/search-recent-notes.js";

interface RawSearchNote {
  readonly title: string;
  readonly author: string;
  readonly publishedAtText: string;
  readonly likeCountText: string;
  readonly noteId: string;
  readonly url: string;
}

export async function searchRecentNotesAction(
  pageSession: PageSession,
  input: SearchRecentNotesInput,
  logger: Logger
): Promise<SearchRecentNotesResult> {
  const searchUrl = buildSearchUrl(input.keyword);

  logger.info(
    {
      module: "actions",
      action: "search_recent_notes",
      stage: "started",
      keyword: input.keyword,
      scrollCount: input.scrollCount,
      searchUrl
    },
    "Search recent notes started."
  );

  await pageSession.page.goto(searchUrl, {
    waitUntil: "domcontentloaded",
    timeout: 30_000
  });
  await dismissKnownNotices(pageSession);
  await waitForSearchResults(pageSession);

  for (let scrollIndex = 0; scrollIndex < input.scrollCount; scrollIndex += 1) {
    await pageSession.page.evaluate(() => {
      window.scrollBy(0, Math.floor(window.innerHeight * 1.8));
    });
    await pageSession.page.waitForTimeout(1_200);
    await dismissKnownNotices(pageSession);
  }

  const rawNotes = await extractRawSearchNotes(pageSession);
  const notes = normalizeAndSortNotes(input.keyword, rawNotes);

  logger.info(
    {
      module: "actions",
      action: "search_recent_notes",
      stage: "completed",
      keyword: input.keyword,
      collectedCount: rawNotes.length,
      normalizedCount: notes.length
    },
    "Search recent notes completed."
  );

  return {
    keyword: input.keyword,
    searchUrl,
    collectedCount: rawNotes.length,
    notes
  };
}

function buildSearchUrl(keyword: string): string {
  const searchUrl = new URL("https://www.xiaohongshu.com/search_result");
  searchUrl.searchParams.set("keyword", keyword);
  searchUrl.searchParams.set("source", "web_search_result_notes");
  searchUrl.searchParams.set("type", "51");
  return searchUrl.toString();
}

async function waitForSearchResults(pageSession: PageSession): Promise<void> {
  try {
    await pageSession.page.waitForSelector("section.note-item", {
      timeout: 15_000
    });
  } catch {
    await pageSession.page.waitForLoadState("networkidle", {
      timeout: 10_000
    }).catch(() => undefined);
  }
}

async function dismissKnownNotices(pageSession: PageSession): Promise<void> {
  await pageSession.page
    .getByText("我知道了", { exact: true })
    .last()
    .click({ timeout: 1_000 })
    .catch(() => undefined);
}

async function extractRawSearchNotes(
  pageSession: PageSession
): Promise<readonly RawSearchNote[]> {
  const noteLocator = pageSession.page.locator("section.note-item");
  const noteCount = await noteLocator.count();
  const rawNotes: RawSearchNote[] = [];

  for (let noteIndex = 0; noteIndex < Math.min(noteCount, 200); noteIndex += 1) {
    const noteItem = noteLocator.nth(noteIndex);
    const exploreHref = await readLocatorAttribute(
      noteItem.locator('a[href^="/explore/"]').first(),
      "href"
    );
    const titleHref = await readLocatorAttribute(
      noteItem.locator("a.title").first(),
      "href"
    );
    const url = normalizeUrl(exploreHref ?? titleHref, pageSession.page.url());
    const title = await readLocatorText(noteItem.locator("a.title").first());

    if (title === "" || url === "") {
      continue;
    }

    rawNotes.push({
      title,
      author: await readLocatorText(noteItem.locator(".name").first()),
      publishedAtText: await readLocatorText(noteItem.locator(".time").first()),
      likeCountText: await readLocatorText(noteItem.locator(".count").first()),
      noteId: readNoteId(url),
      url
    });
  }

  return rawNotes;
}

async function readLocatorText(locator: Locator): Promise<string> {
  const textContent = await locator.textContent({ timeout: 1_500 }).catch(() => "");
  return textContent?.replace(/\s+/g, " ").trim() ?? "";
}

async function readLocatorAttribute(
  locator: Locator,
  attributeName: string
): Promise<string | null> {
  return locator.getAttribute(attributeName, { timeout: 1_500 }).catch(() => null);
}

function normalizeUrl(href: string | null, baseUrl: string): string {
  if (href === null || href.trim() === "") {
    return "";
  }

  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return "";
  }
}

function readNoteId(url: string): string {
  try {
    const parsedUrl = new URL(url);
    const pathParts = parsedUrl.pathname.split("/").filter(Boolean);
    return pathParts[pathParts.length - 1] ?? "";
  } catch {
    return "";
  }
}

function normalizeAndSortNotes(
  keyword: string,
  rawNotes: readonly RawSearchNote[]
): readonly SearchRecentNote[] {
  const now = new Date();
  const seenNoteKeys = new Set<string>();
  const notes: SearchRecentNote[] = [];

  for (const rawNote of rawNotes) {
    const noteKey = rawNote.noteId || rawNote.url;

    if (seenNoteKeys.has(noteKey)) {
      continue;
    }

    seenNoteKeys.add(noteKey);

    const parsedDate = parseXiaohongshuDate(rawNote.publishedAtText, now);

    notes.push({
      keyword,
      title: rawNote.title,
      author: rawNote.author,
      publishedAtText: rawNote.publishedAtText,
      publishedAt: parsedDate?.toISOString() ?? "",
      ageDays: parsedDate === undefined ? undefined : calculateAgeDays(parsedDate, now),
      likeCountText: rawNote.likeCountText,
      noteId: rawNote.noteId,
      url: rawNote.url
    });
  }

  return notes.sort((left, right) => {
    const leftTime = left.publishedAt === "" ? 0 : Date.parse(left.publishedAt);
    const rightTime = right.publishedAt === "" ? 0 : Date.parse(right.publishedAt);
    return rightTime - leftTime;
  });
}

function parseXiaohongshuDate(
  publishedAtText: string,
  now: Date
): Date | undefined {
  const value = publishedAtText.trim();

  if (value === "") {
    return undefined;
  }

  if (value === "刚刚") {
    return new Date(now);
  }

  const minuteMatch = /^(\d+)\s*分钟前$/.exec(value);

  if (minuteMatch !== null) {
    return addMilliseconds(now, -Number(minuteMatch[1]) * 60 * 1_000);
  }

  const hourMatch = /^(\d+)\s*小时前$/.exec(value);

  if (hourMatch !== null) {
    return addMilliseconds(now, -Number(hourMatch[1]) * 60 * 60 * 1_000);
  }

  if (value === "今天") {
    return startOfLocalDay(now);
  }

  if (value === "昨天") {
    return addDays(startOfLocalDay(now), -1);
  }

  if (value === "前天") {
    return addDays(startOfLocalDay(now), -2);
  }

  const dayMatch = /^(\d+)\s*天前$/.exec(value);

  if (dayMatch !== null) {
    return addDays(startOfLocalDay(now), -Number(dayMatch[1]));
  }

  const weekMatch = /^(\d+)\s*周前$/.exec(value);

  if (weekMatch !== null) {
    return addDays(startOfLocalDay(now), -Number(weekMatch[1]) * 7);
  }

  const fullDateMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);

  if (fullDateMatch !== null) {
    return new Date(
      Number(fullDateMatch[1]),
      Number(fullDateMatch[2]) - 1,
      Number(fullDateMatch[3])
    );
  }

  const monthDayMatch = /^(\d{1,2})-(\d{1,2})$/.exec(value);

  if (monthDayMatch !== null) {
    return new Date(
      now.getFullYear(),
      Number(monthDayMatch[1]) - 1,
      Number(monthDayMatch[2])
    );
  }

  return undefined;
}

function calculateAgeDays(publishedAt: Date, now: Date): number {
  const ageMilliseconds = startOfLocalDay(now).getTime() -
    startOfLocalDay(publishedAt).getTime();
  return Math.max(0, Math.floor(ageMilliseconds / 86_400_000));
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, dayCount: number): Date {
  return addMilliseconds(date, dayCount * 86_400_000);
}

function addMilliseconds(date: Date, milliseconds: number): Date {
  return new Date(date.getTime() + milliseconds);
}
