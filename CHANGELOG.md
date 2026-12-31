# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.12] - 2026-12-31

### Security

- Raised the `glob` override to 15.0.14 (and `minimatch` to 11.0.26, which it requires) to resolve four Dependabot
  alerts; dev tooling only, no change to the shipped extension

## [1.2.11] - 2026-12-31

### Security

- Raised the `minimatch` override to 11.0.25 to resolve a Dependabot alert (GHSA-p9q2-3w37-w9wr); dev tooling
  only, no change to the shipped extension

## [1.2.10] - 2026-12-29

### Changed

- Updated the Chrome publishing doc: branch protection now applies to admins, so direct pushes to `main` can no
  longer publish unchecked; no change to the shipped extension

## [1.2.9] - 2026-12-29

### Fixed

- Store publishing runs again: the Publish stores workflow now triggers on pushes to `main` instead of
  `pull_request_target`, which GitHub blocks in public repositories by default, so runs since 2026-12-04 failed at startup; no
  change to the shipped extension

## [1.2.8] - 2026-12-04

### Security

- Added `glob` 15.0.0 and `minimatch` 11.0.10 overrides to resolve the open Dependabot alerts (minimatch DoS and
  `escape()` issues, glob `ignore` brace-expansion limit); dev tooling only, no change to the shipped extension

## [1.2.7] - 2026-11-09

### Changed

- Bumped dev tooling `stylelint` to 18.0.0 and `stylelint-config-standard` to 41.0.0 (which requires stylelint 18); no
  change to the shipped extension

## [1.2.6] - 2026-11-02

### Changed

- Added job timeouts to the change detection and Chrome Web Store publish jobs so a hung request cannot block the
  serialized store publishing
- Added a two-minute `--max-time` to every Chrome Web Store API request in the publish job so a hung request fails
  fast

## [1.2.5] - 2026-11-02

### Added

- Publish jobs for Firefox Add-ons (AMO) and Microsoft Edge Add-ons that run beside the Chrome Web Store job after a
  pull request that changes shipped extension files is merged into `main`
- `scripts/publish-firefox-addons.mjs` and `scripts/publish-edge-addons.mjs` with tests
- Firefox and Edge publishing automation guides in `docs/publishing/firefox.md` and `docs/publishing/edge.md`

### Changed

- Renamed the Chrome Web Store workflow to `.github/workflows/publish-stores.yml`; the change detection job now
  gates all three stores

## [1.2.4] - 2026-10-28

### Added

- GitHub Actions workflow that submits the extension to the Chrome Web Store after a pull request that changes
  shipped extension files is merged into `main`
- Chrome Web Store publishing guide in `docs/publishing/chrome.md`

### Changed

- The release gate now requires a version bump and changelog entry on every pull request except Dependabot pull
  requests
- The version and changelog gate in CI runs on pull requests only

## [1.2.3] - 2026-10-11

### Changed

- Added the repository baseline for Node, quality gates, GitHub automation, and contributor documentation.

## [1.2.2] - 2026-09-21

### Added

- README store install links for Chrome, Firefox, and Edge
- README install-from-source instructions for loading the extension from the repository

## [1.2.1] - 2026-09-17

### Fixed

- Paste decode errors no longer reappear after clearing the request list
- Rapid Decode clicks no longer create duplicate captured requests
- DevTools disconnects the panel port when postMessage fails, surfacing connection-lost feedback

### Added

- Integration tests for the devtools-to-panel capture flow
- Regression tests for stale network captures and filter-empty detail clearing

## [1.2.0] - 2026-09-17

### Added

- c8 coverage reporting with `npm run test:coverage` and a 90% per-file threshold
- `devtools.test.js`, `panel.test.js`, and a shared browser test harness
- CI and pre-commit enforcement of the coverage gate
- Firefox AMO support via `browser_specific_settings.gecko` in `manifest.json`
- Cross-browser DevTools theme handling for Chrome, Edge, and Firefox
- Publishing guides for Microsoft Edge Add-ons and Firefox AMO

### Fixed

- Oversized pasted cURL shows panel feedback locally and returns a decode error from devtools
- Paste error and hint clear when the request list is cleared
- Decompressed size-limit failures no longer fall through to a second zlib attempt

## [1.1.4] - 2026-09-17

### Added

- Size limits on `jzb` base64, compressed, and decompressed payloads, plus pasted cURL text
- `isCapturedItem` validation for devtools/panel port messages

### Fixed

- `highlightJson` uses a fixed CSS class map instead of dynamic class names from key strings

## [1.1.3] - 2026-09-17

### Fixed

- New captures stay selected in the detail pane when a filter would hide them from the list
- Clear list ignores in-flight decodes that finish after the user clears captures
- Paste cURL uses the URL that actually contains `jzb=` for request metadata
- Live captures appear newest-first in the panel list

## [1.1.2] - 2026-09-17

### Changed

- Simplified panel list rendering, paste UI helpers, and sidebar layout utilities
- Consolidated network capture decode flow in `devtools.js` via `buildItemFromJzb`
- Streamlined `highlightJson` and curl parameter parsing in `jzb.js`

## [1.1.1] - 2026-09-17

### Changed

- Consolidated captured-item helpers (`buildErrorCapturedItem`, trim, `formatError`, `formatTimestamp`) in `jzb.js`
- Panel avoids redundant list/detail re-renders on capture, selection, and filter
- `highlightJson` key regex derived from a single key set

### Fixed

- Skip URL parsing for network requests that do not contain `jzb=`
- Avoid double curl text normalization when extracting URLs

## [1.1.0] - 2026-09-17

### Added

- DevTools light/dark theme support via `chrome.devtools.panels.themeName`
- Resizable sidebar column in the Decipher JZB panel
- Paste hint when clipboard auto-paste is unavailable in DevTools
- `matchesCapturedRequestSearch` helper and shared `MAX_CAPTURED_REQUESTS` constant
- Tests for `decodeJzb`, zlib-wrapper fallback, `highlightJson` HTML escaping, and search matching

### Changed

- Panel UX: filter and Clear list in sidebar, Clear cURL control, full URL display in list
- Paste cURL uses `execCommand` for clipboard access in DevTools panels
- Decode errors and panel `postMessage` failures are handled separately in devtools

### Fixed

- Base64url padding for `jzb` parameters whose length mod 4 is 2
- 200-request cap enforced consistently in devtools and panel on all capture paths
- Filter hides selected item: detail view now syncs to first visible match
- Port disconnect shows a connection-lost message instead of failing silently
- Paste cURL decoding via `buildCapturedItem` with correct arguments

## [1.0.0] - 2026-09-17

### Added

- Chrome DevTools extension that watches finished network requests for `jzb=` query parameters
- **Decipher JZB** DevTools panel with request list and decoded payload detail view
- URL-safe base64 + zlib + JSON decode pipeline with zlib-wrapper fallback
- Auto-capture of matching network requests (up to 200 per DevTools session)
- Request search/filter by label, URL, method, and common event fields
- Copy decoded JSON to clipboard
- Syntax highlighting for key JSON fields (`type`, `track_event_name`, `visitor_id`, `account_id`, `props`)
- **Paste cURL** flow for manually decoding copied Network requests
- Hardened cURL parsing for quoted URLs, `--url`, multiline commands, and multiple URLs
- Icons at 16, 48, and 128 px for Chrome Web Store listing
- `PRIVACY.md` for local-only processing and store privacy policy URL
- Packaging via `npm run package` to `dist/jzb-decoder/` and `dist/jzb-decoder.zip`
- Screenshot redaction script for store assets (`npm run redact-screenshot`)
- Redacted `docs/screenshots/panel-overview.png` for store listing
- Node tests for decode, cURL extraction, and JSON highlighting
- GitHub Actions CI for tests, packaging, and package verification
- MIT `LICENSE`, `CONTRIBUTING.md`, and repository metadata in `package.json`
- GitHub release `v1.0.0` with attached `jzb-decoder.zip`

### Notes

- Chrome does not allow adding items to the native Network right-click menu;
  the DevTools panel is the supported integration point
- `manifest.json` is the canonical extension version; `package.json` mirrors it for development tooling
