# Build And Usage Guide

## Current Step

Step 2: Documentation.

This guide describes how the project should be built and run once implementation
is approved. The repository currently contains documentation only and no
application code.

## Prerequisites

Required:

- Node.js LTS
- pnpm
- Chrome or Chromium-compatible browser profile prepared by the user
- Playwright browser dependencies after implementation

The project must use pnpm only. Do not use npm or yarn for install, run, or
workspace commands.

## Current Repository State

Current state:

- architecture documentation exists
- system specification exists
- implementation has not started
- no `package.json` is expected until Step 4 is explicitly approved

## Planned Installation Flow

After Step 4 implementation is approved, the expected setup flow is:

```text
pnpm install
pnpm exec playwright install chromium
```

If the implementation uses the branded Chrome channel instead of bundled
Chromium, browser installation requirements may differ. The selected browser
channel must be documented before implementation.

## Planned Environment Variables

Minimum environment:

```text
XHS_USER_DATA_DIR=/absolute/path/to/chrome/user-data-dir
XHS_PROFILE_NAME=profile-name
XHS_HEADLESS=false
XHS_LOG_LEVEL=info
XHS_KEEP_BROWSER_ALIVE=true
```

Notes:

- `XHS_USER_DATA_DIR` must point to a user data directory that is not in active
  use by another Chrome or Playwright process.
- For persistent Playwright contexts, the user data directory is the parent of
  the Chrome profile path shown by `chrome://version`.
- Do not use the everyday default Chrome profile for automation. Use a separate
  automation profile directory.
- Do not put secrets, cookies, or account credentials into environment
  variables unless a future security model explicitly supports them.

## Planned Run Commands

After Step 4 implementation, expected commands should include:

```text
pnpm run dev
pnpm run start
pnpm run check
```

Planned meanings:

- `pnpm run dev`: run the framework in development mode
- `pnpm run start`: run the compiled framework
- `pnpm run check`: run type checks and fast validation

Exact commands must be updated when implementation files are created.

## Profile Preparation

The framework does not log in to Xiaohongshu accounts.

User responsibilities:

- create or choose an automation-specific Chrome profile
- log in manually outside the framework
- close Chrome before handing the profile directory to the framework
- maintain account and session lifecycle

Framework responsibilities:

- load the provided profile directory
- create a persistent context
- verify that a page can be used
- print profile metadata without exposing sensitive session data

## Expected Phase 1 Verification

After implementation, a successful run should show structured logs for:

- configuration loaded
- browser context creation started
- browser context creation completed
- profile verification started
- active profile name
- active user data directory
- page availability
- keep-alive mode or shutdown

## Troubleshooting Rules

Invalid profile path:

- check `XHS_USER_DATA_DIR`
- use an absolute path
- confirm the directory exists

Profile already in use:

- close Chrome and other Playwright processes using the same directory
- use a separate automation profile directory

Browser exits immediately:

- confirm the profile is not the everyday default Chrome profile
- check Chrome policy limitations for remote debugging and profile automation
- review Playwright browser launch options

Missing Playwright browser:

- install browser binaries with pnpm-compatible commands after implementation
- do not mix npm or yarn commands

## Documentation Maintenance

When dependencies or external systems are added:

- update `docs/INTEGRATION_DOCS.md`
- record official docs URLs
- record the date the links were checked
- avoid relying on unofficial mirrors unless there is no official source

When implementation changes architecture:

- update `docs/ARCHITECTURE.md`
- update `docs/SPEC.md`
- update `docs/nextsession.md`

