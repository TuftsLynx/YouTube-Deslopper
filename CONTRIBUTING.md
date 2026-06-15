# Contributing to YouTube Deslopper

Thanks for helping! This project flags AI-generated and content-mill videos, which is
inherently subjective and carries a real risk of harming creators. Please keep the
[ethics guidance](#ethics--false-positives) in mind for anything touching detection.

## Getting started

```bash
npm ci
npm run dev        # Chrome build (watch) into dist-chrome/
npm run validate   # typecheck + lint + format + test — must pass before a PR
```

Node ≥ 20 (see [`.nvmrc`](./.nvmrc)).

## Project conventions

- **`src/core/` is pure.** No `chrome.*`/`browser.*`, no DOM, no network. This is what
  keeps detection unit-testable. Browser glue lives in `src/lib/`, `src/content/`,
  `src/background/`, `src/popup/`, `src/options/`.
- **TypeScript strict**, ESLint (flat config) + Prettier. Run `npm run lint:fix` and
  `npm run format`.
- Commits: small and focused. Conventional Commit prefixes (`feat:`, `fix:`, `docs:`,
  `refactor:`, `test:`) are appreciated but not enforced.

## Adding a detection signal

1. Create a module in [`src/core/signals/`](./src/core/signals) implementing
   `SignalModule` (`evaluate(data, config)` returns a `SignalResult` or `null`).
2. Pick a sensible `category` (`ai` / `mill` / `both`), `tier`, and conservative
   `defaultWeight`. Inferential signals are deliberately capped — don't fight that.
3. Register it in [`src/core/signals/index.ts`](./src/core/signals/index.ts).
4. Add unit tests in [`tests/`](./tests). Cover both the firing and non-firing cases.

## Channel lists

The bundled lists live in [`src/data/`](./src/data) and conform to
[`channel-list.schema.json`](./src/data/channel-list.schema.json).

- **Key entries on the immutable `channelId` (`UC…`)** whenever possible; handles and
  names change.
- Every entry needs a `note` explaining the rationale (it's shown to users as evidence).
- Adding a channel is an editorial act. It must be reviewed, justified, and is always
  user-overridable. Bad-faith or unsupported additions will be rejected.

## Ethics & false-positives

- Default to **silence** when uncertain; prefer the lower-severity tier.
- Use language like "signals suggest" / "YouTube disclosed", never "this is AI".
- Be mindful that heuristics disproportionately affect non-native speakers, hobbyists,
  and certain genres. If a change increases false-positive risk, justify it.
- If you were mislabeled, open an issue with the **false-positive** template.

## Pull requests

- Ensure `npm run validate` passes locally; CI runs the same plus the cross-browser build.
- Describe the user-visible effect and any new false-positive risk.
- For Firefox-affecting changes, note that `web-ext lint` runs against `dist-firefox` in CI.
