# LeetMetric Chrome Quick Capture (Manifest V3)

This extension sends the currently viewed LeetCode problem into the LeetMetric dashboard as a prefilled private revision item.

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose this `extension/` directory.
6. Open a LeetCode problem page and click the LeetMetric extension icon.

The popup detects the problem title, canonical problem URL and best-effort difficulty. Review the details, then choose **Add to LeetMetric**. A dashboard tab opens with the revision form prefilled. Sign in and submit the form to save it.

## Permissions

- `activeTab`: access the active LeetCode tab only after the user opens the extension.
- `scripting`: run a focused fallback extraction in the active tab if the content script is unavailable.
- Host matching is limited to LeetCode problem pages. The extension does not request cookies, webRequest, browsing history, all-sites access or background network access.

## Data handling

The extension reads the current problem title, problem URL and a best-effort difficulty label. It does not read submissions, code editor contents, account credentials, cookies or hidden profile data. It does not send page data to an AI provider or other third party. The only navigation it performs is to the configured LeetMetric dashboard URL with the problem details in query parameters.

To use a different LeetMetric deployment, update `APP_URL` in `popup.js` before loading the extension.

## Known limitations

- Difficulty extraction is best-effort and can fall back to Medium; review it before saving.
- The extension is a manual quick-capture utility, not an automatic submission tracker.
- It currently targets the hosted LeetMetric dashboard and requires the user to be signed in there.
