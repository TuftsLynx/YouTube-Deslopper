# YouTube Deslopper

> Flags AI-generated videos and content-mill channels while you browse YouTube — entirely on-device, no tracking.

[![CI](https://github.com/your-org/YouTube-Deslopper/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/YouTube-Deslopper/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-success.svg)](#supported-browsers)

YouTube Deslopper watches the YouTube watch page and surfaces a subtle badge or a
prominent warning when a video shows signals of being **AI-generated/altered** or
coming from a **low-effort "content mill" channel** — so you can decide whether it's
worth your time. Every flag is **explainable** (it tells you _why_) and
**contestable** (one click to trust a channel).

> ⚠️ Signals are advisory. The extension cannot "watch" the video — it reasons over
> public metadata, YouTube's own disclosures, and curated lists. It will sometimes be
> wrong. See [How detection works](#how-detection-works) and [Limitations](#limitations).

---

## What it does

- 🔎 Reads the watch page (title, channel, description, view/like counts, and
  YouTube's **"altered or synthetic content"** disclosure).
- 🧮 Scores the video on two independent axes — **AI** and **content-mill** — using a
  transparent, weighted [signal engine](#how-detection-works).
- 🏷️ Shows a **subtle badge** for soft signals and a **prominent in-page warning** for
  strong ones, with a list of the exact reasons.
- ✅ Lets you **trust** (allowlist) or **flag** (blocklist) any channel; your choices
  always win over the heuristics.
- 🔒 Runs **100% locally**. No analytics, no telemetry, no accounts, no servers.

> _Add a screenshot or short GIF here once the UI is running._

## Supported browsers

| Browser                                  | Status         | Notes                           |
| ---------------------------------------- | -------------- | ------------------------------- |
| Chrome / Chromium / Edge / Brave / Opera | ✅ Manifest V3 | service-worker background       |
| Firefox                                  | ✅ Manifest V3 | event-page background, `121.0+` |

## Install

### From a store

_Store links will go here once published (Chrome Web Store / Firefox Add-ons)._

### From source (unpacked)

```bash
npm ci
npm run build        # builds dist-chrome/ and dist-firefox/
```

- **Chrome:** open `chrome://extensions`, enable **Developer mode**, click
  **Load unpacked**, and select `dist-chrome/`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click
  **Load Temporary Add-on…**, and select any file in `dist-firefox/` (e.g. `manifest.json`).

Open any YouTube video and the badge/toolbar will reflect the detection.

## How detection works

All detection logic lives in [`src/core/`](./src/core) as **pure functions** — no DOM,
no browser APIs, no network — which is why it's [unit-tested](./tests). The content
script in [`src/content/`](./src/content) is a thin adapter that scrapes the page into
a `VideoData` object and acts on the result.

Each **signal** is an independent module ([`src/core/signals/`](./src/core/signals))
that returns a 0–1 value plus a human-readable reason. Signals are combined per axis
with a **noisy-OR** (`score = 1 − Π(1 − pᵢ)`), and tagged by trust tier:

| Tier          | Examples                                              | Effect                        |
| ------------- | ----------------------------------------------------- | ----------------------------- |
| `firstParty`  | YouTube's synthetic-content disclosure                | strong, can trigger a warning |
| `curated`     | bundled known-AI / known-mill channel lists           | strong, can trigger a warning |
| `user`        | your allowlist / blocklist                            | absolute — always wins        |
| `inferential` | clickbait titles, spammy descriptions, low engagement | weak, **capped**              |

**Anti-false-positive guarantee:** inferential signals alone can never exceed a score
ceiling, so a _prominent warning_ always requires a trustworthy (first-party, curated,
or user) signal. Confidence is reported separately from the score, so a soft `0.7`
reads differently from a `0.7` backed by YouTube's own disclosure.

See [`docs` in the source comments](./src/core/scoring.ts) and the
[research-backed signal set](./src/core/signals) for the full model.

## Configuration

Open the extension **Settings** (popup → _Settings_, or the browser's add-on options):

- Master enable, badge/warning visibility toggles.
- Per-signal enable switches.
- Per-axis **sensitivity thresholds** (badge vs. warning).
- **Allowlist / blocklist** management.
- Opt-in **network signals** (e.g. upload-cadence), off by default.

## Development

Prerequisites: **Node ≥ 20** (see [`.nvmrc`](./.nvmrc)).

```bash
npm ci
npm run dev          # Vite dev build for Chrome into dist-chrome/ (watch)
npm run dev:firefox  # …for Firefox into dist-firefox/
npm run build        # production build for both targets
```

Project layout:

```
src/
  core/      pure detection engine (types, signals, scoring) — unit-tested
  content/   YouTube DOM extraction + in-page overlay (isolated world)
  background/ service worker / event page (badge + per-tab cache)
  lib/       browser polyfill, settings, storage, messaging
  popup/     toolbar popup (vanilla HTML/CSS/TS)
  options/   full settings page
  data/      bundled channel lists + pattern data
  icons/     icon source (svg) + generated PNGs
tests/       vitest unit tests for the core engine
manifest.config.ts   one manifest → Chrome + Firefox variants
```

## Testing & quality

```bash
npm run validate   # typecheck + lint + format:check + test
npm test           # vitest
npm run typecheck
npm run lint
```

Detection logic is pure, so adding a test case is just feeding a `VideoData` object to
`analyze()` — see [`tests/analyze.test.ts`](./tests/analyze.test.ts).

## Privacy

The extension processes everything **locally in your browser**. It makes **no**
analytics or telemetry requests, stores your settings only in local extension storage,
and (unless you opt into network signals) makes no requests beyond the YouTube pages
you're already viewing. See [`PRIVACY.md`](./PRIVACY.md).

### Permissions

| Permission                              | Why                                                         |
| --------------------------------------- | ----------------------------------------------------------- |
| `storage`                               | Persist your settings, allowlist, and blocklist locally.    |
| `host_permissions: *://*.youtube.com/*` | Read the watch page to detect signals and show the overlay. |

## Limitations

- It **cannot detect AI from the video/audio itself** — no client-side model watches
  the pixels or listens to the voice. AI signals come from disclosures, curated lists,
  and self-disclosure in text.
- YouTube's disclosure depends on creator/YouTube compliance; many AI videos are
  undisclosed (false negatives), and it also covers benign edits.
- Heuristic signals are confounded by genre, language, and legitimate styles — hence
  the conservative weighting, the score ceiling, and the always-available allowlist.
- YouTube changes its DOM frequently; selectors may need maintenance.

## Contributing

See [`CONTRIBUTING.md`](./CONTRIBUTING.md). CI must pass (`npm run validate`). To report
a channel that was mislabeled, please use the **false-positive** issue template.

## License

[MIT](./LICENSE).

## Disclaimer

Not affiliated with, endorsed by, or sponsored by YouTube or Google. "YouTube" is a
trademark of Google LLC. Provided **as-is**, without warranty. Use at your own risk and
in accordance with YouTube's Terms of Service.
