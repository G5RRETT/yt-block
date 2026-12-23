# YT Block

A Manifest V3 Chrome extension that blocks YouTube Shorts.

- Redirects any `/shorts` page (including channel Shorts tabs) to the YouTube home page, using a `declarativeNetRequest` rule for full page loads and history guards for in-app navigation.
- Removes Shorts shelves, sidebar entries, tabs and video tiles from the page as YouTube renders them.

## Install locally

```sh
pnpm install
pnpm build
```

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click **Load unpacked** and pick the `dist/` folder.

## Commands

```sh
pnpm build    # bundle the extension into dist/
pnpm package  # build and zip it for the Chrome Web Store into packages/
pnpm test     # vitest
pnpm tsc      # type check
pnpm lint     # oxlint
pnpm format   # oxfmt
```

## Layout

- `manifest.json` — extension manifest.
- `src/content.ts` — content script: redirects Shorts routes and prunes Shorts links.
- `src/shorts.ts` — URL matching, unit tested in `src/shorts.test.ts`.
- `rules/shorts-rules.json` — `declarativeNetRequest` redirect rule.
- `styles/block.css` — hides Shorts entry points before the content script runs.
- `scripts/` — esbuild build and zip packaging.
