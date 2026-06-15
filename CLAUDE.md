# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## What this is

A cross-browser (Chrome + Firefox) **Manifest V3** browser extension that flags
AI-generated videos and content-mill channels on YouTube using only on-device signals.
Built with **Vite + TypeScript** via `vite-plugin-web-extension`.

## Commands

```bash
npm ci               # install
npm run dev          # Chrome dev build (watch) -> dist-chrome/
npm run dev:firefox  # Firefox dev build (watch) -> dist-firefox/
npm run build        # clean + typecheck + build both targets
npm run typecheck    # tsc --noEmit
npm run lint         # eslint .
npm run format       # prettier --write .
npm test             # vitest run
npm run validate     # typecheck + lint + format:check + test (what CI runs)
npm run icons        # regenerate src/icons/*.png from the pure-node generator
```

## Architecture (important)

- **`src/core/` is PURE.** No `chrome.*`/`browser.*`, no DOM, no network, no imports
  from `src/lib` or `src/content`. This is what makes detection unit-testable. Do not
  break this boundary — if core needs runtime data, pass it in via `AnalysisConfig`.
- **`src/content/`** turns the YouTube page into a `VideoData` object (resilient,
  text/aria-based selectors with fallbacks) and renders a Shadow-DOM overlay.
- **`src/background/`** is the service worker (Chrome) / event page (Firefox). It holds
  no durable in-memory state — it can be torn down when idle.
- **`src/lib/`** is the browser-glue layer: `browser` (webextension-polyfill),
  `settings`, `storage`, `messaging`.
- **`manifest.config.ts`** generates the per-browser manifest. Chrome gets
  `background.service_worker`; Firefox gets `background.scripts` + `browser_specific_settings.gecko`.

## Detection model

Signals are independent `SignalModule`s in `src/core/signals/`, registered in
`signals/index.ts`. They're combined per axis with a **noisy-OR** and tiered by trust
(`firstParty` / `curated` / `user` / `inferential`). Inferential-only scores are
**capped** below the warning threshold (`INFERENTIAL_CEILING` in `scoring.ts`) — this is
the core anti-false-positive guarantee. Keep it intact.

## Conventions

- TypeScript strict; ESLint flat config (`eslint.config.js`) + Prettier own style.
- Prefer pure functions and explicit config over globals.
- Adding a signal = new module + register + tests (firing and non-firing cases).
- Channel-list entries key on the immutable `UC…` channel id and need a `note`.
- Be conservative and ethical about flagging creators (see `CONTRIBUTING.md`).

## Gotchas

- Content scripts run in an isolated world; page globals like `ytInitialPlayerResponse`
  are read by scraping inline `<script>` text (see `youtube-dom.ts`), not `window.*`.
- The webextension-polyfill must only be imported by extension-context code, never by
  `src/core` (it throws outside a browser, which would break tests).
- Firefox has no service worker; never assume `background.service_worker` cross-browser.
