# Xiaohongshu Helper System Specification

## Current Step

Step 2: Documentation.

This document defines the system specification for the current project phase. It
contains no implementation code.

## Purpose

Xiaohongshu Helper is a Node.js and Playwright framework for browser-based data
collection tasks. The framework is designed to reuse a real Chrome profile,
execute browser automation tasks through a unified lifecycle, and remain easy
for AI agents to understand and extend across sessions.

The current phase focuses only on framework initialization and profile
verification.

## Current Phase Scope

The current phase must support:

- reading runtime configuration from environment variables
- validating required configuration before browser startup
- loading a user-provided Chrome user data directory
- launching a Playwright persistent browser context
- verifying that the context and page are usable
- opening the configured start URL after profile verification
- printing the configured profile information
- keeping the browser alive for manual inspection when requested
- shutting down cleanly when the process exits

The current phase must not include:

- account login
- data scraping actions beyond profile verification
- storage adapters
- proxy support
- queue or scheduler
- distributed execution
- UI
- plugin system

## Technology Choices

| Area | Choice | Current Status |
| --- | --- | --- |
| Runtime | Node.js | Required |
| Language | TypeScript | Planned for explicit contracts |
| Browser automation | Playwright | Required |
| Package manager | pnpm | Required |
| Configuration | Environment variables | Required |
| Schema validation | Zod | Planned |
| Structured logging | Pino | Planned |
| Queue layer | TBD | Future phase |
| Storage layer | TBD | Future phase |
| Monitoring | TBD beyond logs | Future phase |

## Non-Functional Requirements

Priority order:

```text
Maintainability
>
Extensibility
>
Performance
```

Requirements:

- modules must be understandable in isolation
- configuration must be explicit and centralized
- runtime lifecycle must be consistent
- browser profile handling must fail fast on invalid input
- logs must be structured
- sensitive browser state must not be logged
- future modules must be added without rewriting core lifecycle code

## Configuration Specification

Minimum configuration:

| Name | Required | Description |
| --- | --- | --- |
| `XHS_USER_DATA_DIR` | Yes | Chrome user data directory used by Playwright persistent context |
| `XHS_PROFILE_NAME` | Yes | Human-readable profile name printed in logs |
| `XHS_BROWSER_MODE` | No | `launch` starts Chrome, `connect` attaches to an existing Chrome over CDP |
| `XHS_CDP_URL` | No | CDP endpoint used in `connect` mode |
| `XHS_HEADLESS` | No | Browser headless mode, defaults to `false` |
| `XHS_BROWSER_CHANNEL` | No | Browser channel, defaults to `chrome`; use `bundled` for Playwright Chromium |
| `XHS_EXECUTABLE_PATH` | No | Explicit Chrome executable path |
| `XHS_PROFILE_DIRECTORY` | No | Chrome profile directory name, passed as `--profile-directory` |
| `XHS_LOCALE` | No | Browser locale, defaults to `zh-CN` |
| `XHS_TIMEZONE_ID` | No | Browser timezone, defaults to `Asia/Shanghai` |
| `XHS_VIEWPORT_WIDTH` | No | Browser viewport width, defaults to `1366` |
| `XHS_VIEWPORT_HEIGHT` | No | Browser viewport height, defaults to `768` |
| `XHS_DEVICE_SCALE_FACTOR` | No | Browser device scale factor, defaults to `1` |
| `XHS_BROWSER_FLAGS` | No | JSON string array or comma-separated browser launch flags |
| `XHS_IGNORE_DEFAULT_ARGS` | No | Playwright default launch arguments to remove |
| `XHS_START_URL` | No | Page opened after profile verification, defaults to `https://www.xiaohongshu.com/` |
| `XHS_LOG_LEVEL` | No | Structured log level, defaults to `info` |
| `XHS_KEEP_BROWSER_ALIVE` | No | Whether to keep browser open for manual inspection, defaults to `false` |
| `XHS_INTERACTIVE_LOGIN_ON_MISSING_USER` | No | Whether to open a headed login window after a headless missing-user result, defaults to `false` |

Search CLI configuration:

| Name | Required | Description |
| --- | --- | --- |
| `XHS_SEARCH_RECENT_DAYS` | No | Search CLI recent-day filter, defaults to `30`; `0` disables date filtering |
| `XHS_SEARCH_LIMIT` | No | Search CLI maximum printed results per keyword, defaults to `10` |
| `XHS_SEARCH_SCROLLS` | No | Search CLI page scroll count per keyword, defaults to `2` |
| `XHS_SEARCH_LOG_LEVEL` | No | Search CLI structured log level, defaults to `warn` |

Future configuration:

| Name | Phase | Description |
| --- | --- | --- |
| `XHS_TIMEOUT_MS` | Phase 2 | Default action timeout |
| `XHS_RETRY_COUNT` | Phase 2 | Retry count for recoverable failures |
| `XHS_PROXY_SERVER` | Future | Proxy server |
| `XHS_CONCURRENCY` | Future | Parallel task limit |
| `XHS_STORAGE_TARGET` | Future | Storage adapter target |

Configuration rules:

- all environment values are strings before validation
- parsing and defaulting happen only in the configuration module
- invalid required configuration is non-recoverable
- modules receive a validated configuration object instead of reading
  environment variables directly
- `XHS_BROWSER_MODE=connect` attaches to an existing Chrome and must not close
  the user's browser
- `XHS_CDP_URL` must use `http`, `https`, `ws`, or `wss`
- `XHS_BROWSER_FLAGS` should use JSON when a flag value contains commas
- `XHS_EXECUTABLE_PATH` must be an absolute file path when provided
- `XHS_PROFILE_DIRECTORY` should be used instead of embedding
  `--profile-directory` inside `XHS_BROWSER_FLAGS`
- browser locale, timezone, viewport, and device scale factor must be applied
  through browser context options so headed login and headless runs share one
  consistent desktop environment
- `XHS_IGNORE_DEFAULT_ARGS` should be used sparingly because removing required
  Playwright defaults can break automation
- `XHS_START_URL` must use `http` or `https`
- `XHS_INTERACTIVE_LOGIN_ON_MISSING_USER=true` is only supported in `launch`
  mode; it must not attempt to log in inside a headless browser
- search CLI configuration is loaded by `src/scripts/search-recent-notes.ts`
  and must not change the MVP runtime behavior

## Module Contracts

### Configuration

Input:

- process environment

Output:

- validated runtime configuration object

Failure mode:

- invalid or missing required configuration fails before browser startup

### Runtime

Input:

- validated runtime configuration
- selected action

Output:

- lifecycle result and structured logs

Failure mode:

- logs top-level failure, closes resources, exits with non-zero status

### Browser

Input:

- profile path
- browser mode
- CDP URL
- headless setting
- browser channel
- executable path
- profile directory
- browser flags
- ignored Playwright default args

Output:

- Playwright persistent browser context

Failure mode:

- profile load or browser startup failure is non-recoverable

### Context

Input:

- persistent browser context

Output:

- page session and context metadata

Failure mode:

- page creation failure is non-recoverable for the current phase

### Profile Verification Action

Input:

- page session
- profile metadata

Output:

- raw verification result

Expected behavior:

- confirms a page can be created or reused
- optionally navigates to a known page only if configured
- prints profile name and user data directory through structured logs

### Open Start Page Action

Input:

- page session
- start URL

Output:

- raw navigation result

Expected behavior:

- navigates to the configured start URL
- waits for `domcontentloaded`
- logs start URL, final URL, page title, and page ready state
- does not inspect cookies, tokens, local storage, or account secrets

### Print Current User Action

Input:

- page session after start page navigation

Output:

- visible current user metadata

Expected behavior:

- finds the sidebar current-user profile link labeled `我`
- opens the visible profile page
- logs nickname, Xiaohongshu ID, user ID, description, and profile URL
- does not inspect cookies, tokens, local storage, or account secrets

### Search Recent Notes Action

Input:

- page session
- keyword
- scroll count

Output:

- keyword
- search URL
- collected card count
- normalized note list sorted by parsed publish date

Expected behavior:

- opens Xiaohongshu note search for the keyword
- collects visible `section.note-item` cards
- extracts title, author, visible publish time, like count, note ID, and URL
- deduplicates notes by note ID or URL
- parses common Xiaohongshu time formats such as `3天前`, `05-27`, and
  `2025-12-04`
- does not inspect cookies, tokens, local storage, or account secrets
- treats site selector changes as recoverable maintenance work, not a reason to
  scatter scraping logic across modules

### Transform

Input:

- raw action result

Output:

- structured data object

Current phase:

- no dedicated transform required unless action output becomes structured

### Storage

Input:

- structured data

Output:

- persisted result

Current phase:

- not implemented

### Monitoring

Input:

- lifecycle events
- action events
- errors

Output:

- structured log records

Required current log events:

- configuration loaded
- browser context creation started
- browser context creation completed
- profile verification started
- profile verification completed
- start page navigation started
- start page navigation completed
- current user lookup started
- current user lookup completed
- shutdown started
- shutdown completed

## Data Models

Runtime configuration:

```text
RuntimeConfig
  profile.userDataDir
  profile.profileName
  browser.connectionMode
  browser.cdpUrl
  browser.headless
  browser.channel
  browser.executablePath
  browser.profileDirectory
  browser.flags
  browser.ignoredDefaultArgs
  navigation.startUrl
  runtime.keepBrowserAlive
  logging.level
```

Profile verification result:

```text
ProfileVerificationResult
  profileName
  userDataDir
  contextAvailable
  pageAvailable
  startedAt
  completedAt
```

These are conceptual contracts for implementation planning, not code.

## Runtime Lifecycle

```text
Start process
        |
        v
Load and validate configuration
        |
        v
Create logger
        |
        v
Launch persistent browser context
        |
        v
Create or reuse page session
        |
        v
Run profile verification action
        |
        v
Open configured start URL
        |
        v
Print profile information
        |
        v
Keep browser alive or shutdown
        |
        v
Close browser context
```

## Error Handling Specification

Recoverable errors:

- navigation timeout
- temporary page readiness failure

Current phase behavior:

- log clearly
- no retry unless retry policy is implemented

Non-recoverable errors:

- missing `XHS_USER_DATA_DIR`
- missing `XHS_PROFILE_NAME`
- profile path does not exist
- profile is already locked by another browser instance
- Playwright cannot launch the persistent context

Current phase behavior:

- fail fast
- log error with module and lifecycle stage
- never log cookies, tokens, or session data
- close any opened resources

## Acceptance Criteria

Step 4 implementation will be accepted when:

- `pnpm install` succeeds
- runtime configuration can be loaded from environment variables
- invalid configuration fails before browser startup
- a valid Chrome user data directory launches through Playwright
- profile name and user data directory are printed through structured logs
- a browser page is available after context creation
- configured start URL can be opened
- browser can remain open when keep-alive mode is enabled
- pressing Enter during keep-alive closes the browser cleanly
- resources close cleanly when keep-alive mode is disabled or interrupted

## Phase Roadmap

Phase 1:

- profile load
- browser initialization
- bootstrap runtime
- profile verification

Phase 2:

- search action
- user action
- note action
- action-level schemas

Phase 3:

- batch task input
- queue
- scheduler

Phase 4:

- storage adapters
- monitoring
- metrics

Phase 5:

- plugin system
- distributed runtime
