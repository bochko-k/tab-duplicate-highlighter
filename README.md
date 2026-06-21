# Tab Duplicate Highlighter

A lightweight Chrome Manifest V3 extension for reviewing open tabs across all browser windows, spotting duplicates, and closing the extras safely.

## Features

- View open tabs grouped by Chrome window.
- Highlight duplicate tabs consistently across windows.
- Open a compact popup summary from the toolbar.
- Use the full manager page for tab review and cleanup.
- Focus any listed tab and bring its window forward.
- Close a single tab or close safe duplicate extras in a group.
- Built-in localization for Ukrainian and English.
- No build step, no framework, no runtime dependencies.

## Duplicate Rules

Duplicates are detected by normalized URL:

- URL fragments are ignored, so `https://example.com/page#one` and `https://example.com/page#two` match.
- Trailing slashes are normalized, so `/docs` and `/docs/` match.
- Query strings remain significant, so `?view=compact` and `?view=full` are different tabs.

When closing duplicate extras, the extension keeps the safest representative:

1. Active tab.
2. Pinned tab.
3. Earliest tab by window and tab index.

Pinned extras are left open by default.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the repository folder.
6. Pin the extension from the Chrome toolbar.

## Localization

Chrome chooses the extension language from the browser UI language.

- `uk` is the default locale.
- `en` is included.
- Unsupported browser languages fall back to Ukrainian.
- User-facing strings live in `_locales/<locale>/messages.json`.

After changing locale files or `default_locale`, reload the extension on `chrome://extensions`.

## Development

Run the test suite:

```bash
npm test
```

The extension is plain HTML, CSS, JavaScript modules, and `manifest.json`.

## Project Structure

```text
.
├── _locales/          # Chrome i18n message files
├── src/               # Shared extension logic
├── tests/             # Node test runner tests
├── manifest.json      # Chrome extension manifest
├── popup.html         # Toolbar popup
├── manager.html       # Full tab manager page
└── styles.css         # Shared UI styles
```

## License

MIT
