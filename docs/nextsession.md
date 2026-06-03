# Next Session Handoff

## Current Step

Step 4: MVP Implementation.

This document records the repository state after the MVP implementation.

## Current Progress

Completed:

- Step 1 architecture design
- Step 2 documentation
- Step 3 handoff documentation
- Step 4 MVP implementation
- Phase 2 start page navigation extension
- isolated headless Chrome launch validation without touching the daily Chrome
  profile

Not implemented by design:

- Xiaohongshu scraping actions
- storage adapters
- proxy support
- queue or scheduler
- distributed execution
- UI
- plugin system

Latest local validation:

- command mode: `launch`
- headless: `true`
- user data directory:
  `/home/sean/.cache/xiaohongshu-helper/chrome-user-data`
- start URL reached: `https://www.xiaohongshu.com/explore`
- page title reached: `小红书 - 你的生活兴趣社区`
- current user lookup: not found, because the isolated automation profile is
  not logged in

## Architecture Summary

The system is a Node.js and Playwright browser automation framework for
Xiaohongshu data collection tasks. The current MVP loads a user-provided Chrome
profile, creates a persistent browser context, verifies that the context is
usable, opens the configured start URL, prints profile/navigation information,
and optionally keeps the browser alive for manual inspection. The recommended
local default is an isolated automation profile under
`/home/sean/.cache/xiaohongshu-helper/chrome-user-data`, so the framework can
launch Chrome without locking or mutating the user's daily Chrome profile. When
using `connect` mode with the user's daily Chrome profile, the framework must
attach to an already-open Chrome instance and reuse an already-open
Xiaohongshu tab.

Primary layers:

- Configuration: load and validate environment-driven runtime settings
- Runtime: orchestrate boot, run, keep-alive, and shutdown
- Browser: create and close Playwright persistent browser context
- Context: manage page/session access for actions
- Action: execute isolated browser tasks
- Transform: future raw-to-structured conversion
- Storage: future structured data persistence
- Monitoring: structured logs and future metrics
- Types: explicit TypeScript contracts

Current phase flow:

```text
Environment variables
        |
        v
Validated runtime configuration
        |
        v
Persistent browser context
        |
        v
Page session
        |
        v
Profile verification action
        |
        v
Open start page action
        |
        v
Structured logs
        |
        v
Keep alive or shutdown
```

## Completed Parts

Root document:

- `Agent.md`: operating guide for AI agents, required step order, architecture
  principles, git workflow, and implementation guardrails

Docs:

- `docs/ARCHITECTURE.md`: system architecture, module responsibilities, data
  flow, lifecycle, error handling, and decisions
- `docs/SPEC.md`: system specification, config model, module contracts,
  acceptance criteria, and roadmap
- `docs/BUILD.md`: install, environment variables, usage, profile preparation,
  and troubleshooting
- `docs/INTEGRATION_DOCS.md`: official docs URLs for Node.js, Playwright, pnpm,
  TypeScript, tsx, Zod, Pino, Chrome remote debugging policy, and Xiaohongshu
  target
- `docs/nextsession.md`: this handoff file

Implementation:

- `package.json`: pnpm scripts and dependency definitions
- `tsconfig.json`: strict TypeScript configuration
- `.env.example`: shell-friendly environment variable example
- `src/config/runtime-config.ts`: environment parsing and validation
- `src/monitoring/logger.ts`: Pino logger and error serialization
- `src/browser/persistent-context.ts`: Playwright persistent context lifecycle
- `src/context/page-session.ts`: page session creation
- `src/actions/verify-profile-action.ts`: profile availability verification
- `src/actions/open-start-page-action.ts`: open the configured start URL
- `src/actions/print-current-user-action.ts`: open the current user profile and
  print visible account metadata
- `src/runtime/runtime.ts`: boot, run, keep-alive, shutdown lifecycle
- `src/main.ts`: process entry point
- `src/types/start-page-navigation.ts`: start page navigation result contract
- `src/types/current-user.ts`: current user result contract
- `src/types/runtime-result.ts`: runtime result contract
- `tests/runtime-config.test.ts`: configuration validation tests

Git commits completed:

- `feat: add architecture design documentation`
- `feat: add project specification and usage docs`
- `feat: add next session handoff`
- `feat: implement mvp profile verification runtime`
- `feat: add start page navigation action`
- `fix: avoid creating pages in connected chrome`

## Pending Tasks

Immediate validation with the isolated automation profile:

1. Use `XHS_USER_DATA_DIR=/home/sean/.cache/xiaohongshu-helper/chrome-user-data`.
2. Use `XHS_BROWSER_MODE=launch`.
3. Use `XHS_HEADLESS=true` for non-interactive validation, or `false` when the
   user needs to log in manually to the isolated automation profile.
4. Optionally set `XHS_START_URL`; it defaults to
   `https://www.xiaohongshu.com/`.
5. Run `pnpm run dev`.
6. Confirm structured logs show context creation, profile verification, start
   page navigation, and current user lookup.
7. If current user lookup is needed, log in to Xiaohongshu inside the isolated
   automation profile first.

Next feature phase candidates:

1. Add a search action.
2. Add action input schemas.
3. Add raw result contracts.
4. Add transform contracts.
5. Add storage only after a concrete output target is approved.

## Next Actions

For the next feature phase:

- do not add storage, queue, scheduler, proxy, UI, or scraping actions until
  explicitly requested
- keep modules small and locally understandable
- keep environment reads inside the configuration module
- never log cookies, tokens, local storage, or account secrets
- document any dependency or browser-channel decision in
  `docs/INTEGRATION_DOCS.md` and `docs/BUILD.md`

## Risks And Unknowns

Chrome profile handling:

- a Chrome user data directory cannot be reused by multiple active browser
  instances
- default local runs should use the isolated automation profile at
  `/home/sean/.cache/xiaohongshu-helper/chrome-user-data`
- use `XHS_BROWSER_MODE=connect` with a Chrome instance started on
  `http://127.0.0.1:9222` to reuse the original `Profile 7` session without
  launching a second Chrome
- CDP attaches to the whole Chrome process, not to one isolated Chrome profile;
  if multiple profiles are open in that process, the framework cannot reliably
  ask Chrome which profile owns a new page
- in `connect` mode, only reuse an existing `xiaohongshu.com` page; do not
  automatically create a new page because it may land in an unintended profile
- launch mode still requires exclusive access to `XHS_USER_DATA_DIR`
- Chrome remote debugging behavior changed in Chrome 136, so automation should
  use a separate non-standard user data directory
- the default browser channel is `chrome`; set `XHS_BROWSER_CHANNEL=bundled`
  only when using a Playwright-managed Chromium profile

Xiaohongshu target:

- no official Xiaohongshu collection API is selected
- future browser automation behavior may need to account for site changes,
  rate limits, and account safety

Implementation choices made:

- TypeScript is used for explicit contracts
- default browser channel is `chrome`
- `.env.example` uses isolated `launch` mode with `headless=true`
- `XHS_BROWSER_MODE=launch` starts Chrome and needs exclusive profile access
- `XHS_BROWSER_MODE=connect` attaches to an already-open Chrome over CDP
- `XHS_CDP_URL` defaults operationally to `http://127.0.0.1:9222` in connect
  mode when omitted
- connect mode requires an already-open `xiaohongshu.com` page and fails fast
  if one is not found
- `XHS_BROWSER_CHANNEL=bundled` omits the Playwright channel option and uses
  bundled Chromium
- `XHS_EXECUTABLE_PATH` takes precedence over `XHS_BROWSER_CHANNEL`
- `XHS_PROFILE_DIRECTORY` is converted into `--profile-directory=...`
- `XHS_BROWSER_FLAGS` accepts JSON string arrays or comma-separated lists
- `XHS_IGNORE_DEFAULT_ARGS` accepts JSON string arrays or comma-separated lists
- `XHS_START_URL` defaults to `https://www.xiaohongshu.com/`
- keep-alive waits for Enter in an interactive terminal; `SIGINT` and `SIGTERM`
  are still handled as fallbacks
- tests use Node built-in test runner after TypeScript compilation

## Do Not Do Yet

- do not implement scraping actions without a new explicit request
- do not implement storage without a concrete output target
- do not add proxy, queue, scheduler, or plugin infrastructure yet
- do not push commits
