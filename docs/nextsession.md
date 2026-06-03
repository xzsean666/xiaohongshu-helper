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

Not implemented by design:

- Xiaohongshu scraping actions
- storage adapters
- proxy support
- queue or scheduler
- distributed execution
- UI
- plugin system

## Architecture Summary

The system is a Node.js and Playwright browser automation framework for
Xiaohongshu data collection tasks. The current MVP is limited to loading a
user-provided Chrome profile, creating a persistent browser context, verifying
that the context is usable, printing profile information, and optionally keeping
the browser alive for manual inspection.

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
- `src/runtime/runtime.ts`: boot, run, keep-alive, shutdown lifecycle
- `src/main.ts`: process entry point
- `tests/runtime-config.test.ts`: configuration validation tests

Git commits completed:

- `feat: add architecture design documentation`
- `feat: add project specification and usage docs`
- `feat: add next session handoff`

## Pending Tasks

Immediate validation still requiring a real local profile:

1. Create or choose an automation-specific Chrome profile.
2. Log in manually if needed.
3. Close all Chrome instances using that profile directory.
4. Set `XHS_USER_DATA_DIR` to the profile user data directory parent.
5. Set `XHS_PROFILE_NAME`.
6. Run `pnpm run dev`.
7. Confirm structured logs show context creation and profile verification.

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

- a profile directory cannot be reused by multiple active browser instances
- automating the everyday default Chrome profile can be unreliable and unsafe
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
- `XHS_BROWSER_CHANNEL=bundled` omits the Playwright channel option and uses
  bundled Chromium
- `XHS_BROWSER_FLAGS` accepts JSON string arrays or comma-separated lists
- keep-alive waits for `SIGINT` or `SIGTERM`
- tests use Node built-in test runner after TypeScript compilation

## Do Not Do Yet

- do not implement scraping actions without a new explicit request
- do not implement storage without a concrete output target
- do not add proxy, queue, scheduler, or plugin infrastructure yet
- do not push commits

