# Next Session Handoff

## Current Step

Step 3: Context Handoff.

This document records the repository state after architecture and documentation
setup. It contains no implementation code.

## Current Progress

Completed:

- Step 1 architecture design
- Step 2 documentation
- Step 3 handoff documentation

Not started:

- Step 4 implementation

The repository is still documentation-only. No Node.js, TypeScript, Playwright,
or pnpm project files have been created yet.

## Architecture Summary

The system is a Node.js and Playwright browser automation framework for
Xiaohongshu data collection tasks. The current phase is limited to loading a
user-provided Chrome profile, creating a persistent browser context, verifying
that the context is usable, printing profile information, and keeping the
browser alive for manual inspection.

Primary layers:

- Configuration: load and validate environment-driven runtime settings
- Runtime: orchestrate boot, run, and shutdown
- Browser: create and close Playwright persistent browser context
- Context: manage page/session access for actions
- Action: execute isolated browser tasks
- Transform: normalize raw action output when needed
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
- `docs/BUILD.md`: planned setup, environment variables, usage, profile
  preparation, and troubleshooting
- `docs/INTEGRATION_DOCS.md`: official docs URLs for Node.js, Playwright, pnpm,
  TypeScript, Zod, Pino, Chrome remote debugging policy, and Xiaohongshu target
- `docs/nextsession.md`: this handoff file

Git commits completed:

- `feat: add architecture design documentation`
- `feat: add project specification and usage docs`

## Pending Tasks

Step 4 must only begin after explicit user approval.

Suggested Step 4 order:

1. Initialize pnpm and TypeScript project files.
2. Add Playwright, TypeScript, Zod, and Pino dependencies.
3. Create source directories from `docs/ARCHITECTURE.md`.
4. Implement configuration loading and schema validation.
5. Implement structured logger setup.
6. Implement browser persistent context creation.
7. Implement context/page session helper.
8. Implement profile verification action.
9. Implement runtime boot, run, keep-alive, and shutdown lifecycle.
10. Add scripts for development, start, type checking, and validation.
11. Add focused tests where practical, especially configuration validation.
12. Update `docs/BUILD.md` with exact commands and any implementation decisions.
13. Commit implementation with a Step 4 commit message.

## Next Actions

Before implementation:

- ask the user to explicitly approve Step 4
- confirm whether TypeScript is acceptable for implementation
- confirm whether the runtime should use bundled Chromium or branded Chrome
- confirm the expected format for `XHS_BROWSER_FLAGS`

During implementation:

- do not add storage, queue, scheduler, proxy, UI, or scraping actions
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

Xiaohongshu target:

- no official Xiaohongshu collection API is selected
- future browser automation behavior may need to account for site changes,
  rate limits, and account safety

Implementation choices still open:

- whether to launch bundled Chromium or branded Chrome channel
- exact `XHS_BROWSER_FLAGS` parsing format
- whether keep-alive mode should wait forever, wait for keyboard input, or use a
  timeout
- exact test runner choice

## Do Not Do Yet

- do not write application code before user approval
- do not create `package.json` before Step 4 approval
- do not implement scraping actions
- do not implement storage
- do not add proxy, queue, scheduler, or plugin infrastructure
- do not push commits

