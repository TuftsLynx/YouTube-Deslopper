# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial project scaffold: cross-browser (Chrome + Firefox) Manifest V3 extension
  built with Vite + TypeScript via `vite-plugin-web-extension`.
- Pure, unit-tested detection engine (`src/core`) with a pluggable, weighted
  noisy-OR signal model scoring videos on independent AI and content-mill axes.
- Signals: YouTube synthetic-content disclosure, bundled AI/mill channel lists,
  AI-tool mentions, upload cadence (opt-in), clickbait/shouty titles, spammy
  descriptions, and view-to-engagement mismatch.
- Content script with resilient YouTube DOM extraction, SPA-navigation handling, and
  a Shadow-DOM in-page overlay with per-signal evidence and allow/block actions.
- Toolbar popup and full options page (vanilla HTML/CSS/TS) with threshold sliders,
  per-signal toggles, and allowlist/blocklist management.
- Background service worker / event page driving the per-tab toolbar badge.
- Tooling: ESLint (flat config) + Prettier, Vitest, dependency-free icon generation,
  and a GitHub Actions CI pipeline (typecheck, lint, format, test, cross-browser build).

[Unreleased]: https://github.com/your-org/YouTube-Deslopper/commits/main
