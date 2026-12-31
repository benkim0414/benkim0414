# Data loading

The site requests its data from the API. A visitor sees a skeleton during the request, then the page. If the API fails, the visitor sees the fallback snapshot of the release. If that also fails, the visitor sees an error banner and can try again.

## Sub-features

- `data-error` shows the banner when the API and the fallback snapshot fail.
- `data-retry` loads the page after `Try again`.
- `data-skeleton` shows the skeleton while the API does not answer.
- `data-fallback` shows the fallback snapshot after 2 seconds without an answer.
- `data-api` shows the API data and does not request the fallback snapshot.

## How to get to it (user POV)

- Open any page. Each full page load requests the data.
- Choose `Try again` in the error banner.

## Driving it with control-github-io

Preconditions:

- No other run is live in this shell, and port 4310 is free.
- Launch with an API address: `VITE_DATA_API_URL=http://127.0.0.1:4310 control-github-io launch`. Do not use `--skip-build`. Do not run `doctor` before the retry step, because Home is not available then.
- `DATA_API` is `node .claude/skills/verify/scripts/data-api.mjs`. It serves only synthetic data. Keep its process id, and stop only that process.
- `REQUESTS` is the expression `performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => name.includes("snapshot"))`.

- **Error.** Nothing listens on port 4310. Run `control-github-io browser navigate --url /` then `control-github-io browser eval --expression 'document.querySelector("main").innerText'`. The text includes `The portfolio data is not available` and `Try again`. Capture `data-loading/error.png`.
- **Retry with the fallback snapshot.** Run `$DATA_API --write dist/apps/github.io/data/snapshot.json`, `control-github-io browser click --role button --name "Try again"`, and `control-github-io browser ready --selector 'main[aria-label="Home"]'`. Home appears. Evaluate `REQUESTS`. It includes `/data/snapshot.json`.
- **Skeleton.** Start `$DATA_API 4310 hang` in the background. In one shell command, run `control-github-io browser navigate --url /`, `control-github-io browser eval --expression 'document.querySelector("main").getAttribute("aria-label")'`, and `control-github-io browser screenshot --path data-loading/skeleton.png`. The value is `Loading portfolio data`.
- **Fallback after the time limit.** Wait 3 seconds. Run `control-github-io browser ready --selector 'main[aria-label="Home"]'` and evaluate `REQUESTS`. It includes `/v1/snapshot` and `/data/snapshot.json`. Stop the data API.
- **API data.** Start `$DATA_API 4310 ok` in the background. Navigate to `/`, wait for Home, and evaluate `REQUESTS`. It includes `/v1/snapshot` only.
- **Proof.** Keep the two screenshots and each `REQUESTS` value.

## Gotchas

- The skeleton is visible for 2 seconds only. Run its three commands without a pause.
- Without the file `data/snapshot.json`, the preview server returns `index.html` with status 200. The app refuses it, because it is not a valid data set.
- This journey leaves a build with a local API address in `dist/`. Launch the next run without `--skip-build`.
- The deployed API permits only the origins of the site. Do not point a local preview to it.
