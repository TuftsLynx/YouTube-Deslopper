# Privacy Policy

**YouTube Deslopper** is built to be private by default.

## What it does

- All detection runs **locally in your browser**. Video metadata is read from the
  YouTube page you are already viewing and analyzed on-device.
- The extension makes **no analytics, telemetry, tracking, or "phone-home" requests**.
- There are **no accounts**, and no data is sent to the authors or any third party.

## What it stores

- Your **settings**, **allowlist**, and **blocklist** are stored using the browser's
  local extension storage (`storage` permission) and never leave your device.
- A best-effort, in-memory cache of the latest detection per tab is kept by the
  background worker to drive the toolbar badge; it is discarded when the tab closes or
  the browser unloads the worker.

## Network requests

- By default, the extension makes **no** network requests beyond the YouTube pages you
  load yourself.
- An **opt-in** "network signals" setting (off by default) may issue additional
  requests to YouTube (e.g. to estimate a channel's upload cadence). It is disabled
  unless you explicitly enable it.

## Permissions

| Permission            | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `storage`             | Persist your settings/allowlist/blocklist locally.            |
| `*://*.youtube.com/*` | Read the watch page to detect signals and render the overlay. |

## Changes

This policy may change as the extension evolves. Material changes will be noted in
[`CHANGELOG.md`](./CHANGELOG.md).

_Last updated: 2026-06-15._
