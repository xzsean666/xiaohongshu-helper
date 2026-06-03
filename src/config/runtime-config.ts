import { statSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type {
  BrowserChannel,
  BrowserConnectionMode,
  LogLevel,
  RuntimeConfig
} from "../types/runtime.js";

const logLevels = [
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
  "silent"
] as const satisfies readonly LogLevel[];

const browserChannels = [
  "bundled",
  "chromium",
  "chrome",
  "chrome-beta",
  "chrome-dev",
  "chrome-canary",
  "msedge",
  "msedge-beta",
  "msedge-dev",
  "msedge-canary"
] as const satisfies readonly BrowserChannel[];

const browserConnectionModes = [
  "launch",
  "connect"
] as const satisfies readonly BrowserConnectionMode[];

const runtimeEnvironmentSchema = z.object({
  XHS_USER_DATA_DIR: z.string().trim().min(1),
  XHS_PROFILE_NAME: z.string().trim().min(1),
  XHS_BROWSER_MODE: z.string().optional(),
  XHS_CDP_URL: z.string().optional(),
  XHS_HEADLESS: z.string().optional(),
  XHS_BROWSER_CHANNEL: z.string().optional(),
  XHS_EXECUTABLE_PATH: z.string().optional(),
  XHS_PROFILE_DIRECTORY: z.string().optional(),
  XHS_LOCALE: z.string().optional(),
  XHS_TIMEZONE_ID: z.string().optional(),
  XHS_VIEWPORT_WIDTH: z.string().optional(),
  XHS_VIEWPORT_HEIGHT: z.string().optional(),
  XHS_DEVICE_SCALE_FACTOR: z.string().optional(),
  XHS_BROWSER_FLAGS: z.string().optional(),
  XHS_IGNORE_DEFAULT_ARGS: z.string().optional(),
  XHS_START_URL: z.string().optional(),
  XHS_LOG_LEVEL: z.string().optional(),
  XHS_KEEP_BROWSER_ALIVE: z.string().optional(),
  XHS_INTERACTIVE_LOGIN_ON_MISSING_USER: z.string().optional()
});

export class ConfigurationError extends Error {
  readonly details: readonly string[];

  constructor(message: string, details: readonly string[] = []) {
    super(message);
    this.name = "ConfigurationError";
    this.details = details;
  }
}

export function loadRuntimeConfig(
  environmentVariables: NodeJS.ProcessEnv
): RuntimeConfig {
  const parsedEnvironment =
    runtimeEnvironmentSchema.safeParse(environmentVariables);

  if (!parsedEnvironment.success) {
    throw new ConfigurationError(
      "Runtime configuration is invalid.",
      parsedEnvironment.error.issues.map((issue) => {
        const variableName = issue.path.join(".") || "environment";
        return `${variableName}: ${issue.message}`;
      })
    );
  }

  const userDataDir = validateUserDataDir(
    parsedEnvironment.data.XHS_USER_DATA_DIR
  );

  return {
    profile: {
      userDataDir,
      profileName: parsedEnvironment.data.XHS_PROFILE_NAME
    },
    browser: {
      connectionMode: parseBrowserConnectionMode(
        parsedEnvironment.data.XHS_BROWSER_MODE
      ),
      cdpUrl: parseCdpUrl(parsedEnvironment.data.XHS_CDP_URL),
      headless: parseBoolean(
        parsedEnvironment.data.XHS_HEADLESS,
        false,
        "XHS_HEADLESS"
      ),
      channel: parseBrowserChannel(parsedEnvironment.data.XHS_BROWSER_CHANNEL),
      executablePath: parseExecutablePath(
        parsedEnvironment.data.XHS_EXECUTABLE_PATH
      ),
      profileDirectory: parseOptionalNonEmptyString(
        parsedEnvironment.data.XHS_PROFILE_DIRECTORY
      ),
      locale: parseOptionalString(
        parsedEnvironment.data.XHS_LOCALE,
        "zh-CN"
      ),
      timezoneId: parseOptionalString(
        parsedEnvironment.data.XHS_TIMEZONE_ID,
        "Asia/Shanghai"
      ),
      viewport: {
        width: parsePositiveInteger(
          parsedEnvironment.data.XHS_VIEWPORT_WIDTH,
          1366,
          "XHS_VIEWPORT_WIDTH"
        ),
        height: parsePositiveInteger(
          parsedEnvironment.data.XHS_VIEWPORT_HEIGHT,
          768,
          "XHS_VIEWPORT_HEIGHT"
        )
      },
      deviceScaleFactor: parsePositiveNumber(
        parsedEnvironment.data.XHS_DEVICE_SCALE_FACTOR,
        1,
        "XHS_DEVICE_SCALE_FACTOR"
      ),
      flags: parseBrowserFlags(parsedEnvironment.data.XHS_BROWSER_FLAGS),
      ignoredDefaultArgs: parseBrowserFlags(
        parsedEnvironment.data.XHS_IGNORE_DEFAULT_ARGS
      )
    },
    navigation: {
      startUrl: parseStartUrl(parsedEnvironment.data.XHS_START_URL)
    },
    runtime: {
      keepBrowserAlive: parseBoolean(
        parsedEnvironment.data.XHS_KEEP_BROWSER_ALIVE,
        false,
        "XHS_KEEP_BROWSER_ALIVE"
      ),
      interactiveLoginOnMissingUser: parseBoolean(
        parsedEnvironment.data.XHS_INTERACTIVE_LOGIN_ON_MISSING_USER,
        false,
        "XHS_INTERACTIVE_LOGIN_ON_MISSING_USER"
      )
    },
    logging: {
      level: parseLogLevel(parsedEnvironment.data.XHS_LOG_LEVEL)
    }
  };
}

function validateUserDataDir(userDataDir: string): string {
  if (!path.isAbsolute(userDataDir)) {
    throw new ConfigurationError("XHS_USER_DATA_DIR must be an absolute path.", [
      `Received: ${userDataDir}`
    ]);
  }

  let directoryStats;

  try {
    directoryStats = statSync(userDataDir);
  } catch {
    throw new ConfigurationError("XHS_USER_DATA_DIR does not exist.", [
      `Received: ${userDataDir}`
    ]);
  }

  if (!directoryStats.isDirectory()) {
    throw new ConfigurationError("XHS_USER_DATA_DIR must be a directory.", [
      `Received: ${userDataDir}`
    ]);
  }

  return userDataDir;
}

function parseExecutablePath(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }

  const executablePath = value.trim();

  if (!path.isAbsolute(executablePath)) {
    throw new ConfigurationError("XHS_EXECUTABLE_PATH must be an absolute path.", [
      `Received: ${value}`
    ]);
  }

  let fileStats;

  try {
    fileStats = statSync(executablePath);
  } catch {
    throw new ConfigurationError("XHS_EXECUTABLE_PATH does not exist.", [
      `Received: ${value}`
    ]);
  }

  if (!fileStats.isFile()) {
    throw new ConfigurationError("XHS_EXECUTABLE_PATH must be a file.", [
      `Received: ${value}`
    ]);
  }

  return executablePath;
}

function parseOptionalNonEmptyString(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }

  return value.trim();
}

function parseOptionalString(value: string | undefined, defaultValue: string): string {
  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  return value.trim();
}

function parseBoolean(
  value: string | undefined,
  defaultValue: boolean,
  variableName: string
): boolean {
  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  const normalizedValue = value.trim().toLowerCase();

  if (["true", "1", "yes", "y"].includes(normalizedValue)) {
    return true;
  }

  if (["false", "0", "no", "n"].includes(normalizedValue)) {
    return false;
  }

  throw new ConfigurationError(`${variableName} must be a boolean value.`, [
    `Received: ${value}`
  ]);
}

function parseLogLevel(value: string | undefined): LogLevel {
  if (value === undefined || value.trim() === "") {
    return "info";
  }

  const normalizedValue = value.trim().toLowerCase();

  if (isLogLevel(normalizedValue)) {
    return normalizedValue;
  }

  throw new ConfigurationError("XHS_LOG_LEVEL is not supported.", [
    `Received: ${value}`,
    `Allowed: ${logLevels.join(", ")}`
  ]);
}

function parseBrowserConnectionMode(
  value: string | undefined
): BrowserConnectionMode {
  if (value === undefined || value.trim() === "") {
    return "launch";
  }

  const normalizedValue = value.trim().toLowerCase();

  if (isBrowserConnectionMode(normalizedValue)) {
    return normalizedValue;
  }

  throw new ConfigurationError("XHS_BROWSER_MODE is not supported.", [
    `Received: ${value}`,
    `Allowed: ${browserConnectionModes.join(", ")}`
  ]);
}

function parseBrowserChannel(value: string | undefined): BrowserChannel {
  if (value === undefined || value.trim() === "") {
    return "chrome";
  }

  const normalizedValue = value.trim().toLowerCase();

  if (isBrowserChannel(normalizedValue)) {
    return normalizedValue;
  }

  throw new ConfigurationError("XHS_BROWSER_CHANNEL is not supported.", [
    `Received: ${value}`,
    `Allowed: ${browserChannels.join(", ")}`
  ]);
}

function parseCdpUrl(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }

  const trimmedValue = value.trim();

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(trimmedValue);
  } catch {
    throw new ConfigurationError("XHS_CDP_URL must be a valid URL.", [
      `Received: ${value}`
    ]);
  }

  if (!["http:", "https:", "ws:", "wss:"].includes(parsedUrl.protocol)) {
    throw new ConfigurationError(
      "XHS_CDP_URL must use http, https, ws, or wss.",
      [`Received: ${value}`]
    );
  }

  return parsedUrl.toString();
}

function parsePositiveInteger(
  value: string | undefined,
  defaultValue: number,
  variableName: string
): number {
  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  const parsedValue = Number(value.trim());

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new ConfigurationError(`${variableName} must be a positive integer.`, [
      `Received: ${value}`
    ]);
  }

  return parsedValue;
}

function parsePositiveNumber(
  value: string | undefined,
  defaultValue: number,
  variableName: string
): number {
  if (value === undefined || value.trim() === "") {
    return defaultValue;
  }

  const parsedValue = Number(value.trim());

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new ConfigurationError(`${variableName} must be a positive number.`, [
      `Received: ${value}`
    ]);
  }

  return parsedValue;
}

function parseBrowserFlags(value: string | undefined): readonly string[] {
  if (value === undefined || value.trim() === "") {
    return [];
  }

  const trimmedValue = value.trim();

  if (trimmedValue.startsWith("[")) {
    return parseJsonBrowserFlags(trimmedValue);
  }

  return trimmedValue
    .split(",")
    .map((flag) => flag.trim())
    .filter((flag) => flag.length > 0);
}

function parseStartUrl(value: string | undefined): string {
  if (value === undefined || value.trim() === "") {
    return "https://www.xiaohongshu.com/";
  }

  const trimmedValue = value.trim();

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(trimmedValue);
  } catch {
    throw new ConfigurationError("XHS_START_URL must be a valid URL.", [
      `Received: ${value}`
    ]);
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new ConfigurationError("XHS_START_URL must use http or https.", [
      `Received: ${value}`
    ]);
  }

  return parsedUrl.toString();
}

function parseJsonBrowserFlags(value: string): readonly string[] {
  let parsedValue: unknown;

  try {
    parsedValue = JSON.parse(value);
  } catch {
    throw new ConfigurationError(
      "XHS_BROWSER_FLAGS must be valid JSON or a comma-separated list.",
      [`Received: ${value}`]
    );
  }

  if (
    !Array.isArray(parsedValue) ||
    !parsedValue.every((flag) => typeof flag === "string")
  ) {
    throw new ConfigurationError("XHS_BROWSER_FLAGS JSON must be a string array.");
  }

  return parsedValue
    .map((flag) => flag.trim())
    .filter((flag) => flag.length > 0);
}

function isLogLevel(value: string): value is LogLevel {
  return logLevels.includes(value as LogLevel);
}

function isBrowserConnectionMode(value: string): value is BrowserConnectionMode {
  return browserConnectionModes.includes(value as BrowserConnectionMode);
}

function isBrowserChannel(value: string): value is BrowserChannel {
  return browserChannels.includes(value as BrowserChannel);
}
