# IndiaMART Data Export Extension

A Chrome Extension to export IndiaMART seller dashboard data to CSV.

## Features
- Scrapes leads from the dashboard.
- Exports to CSV.
- Modular architecture for future portal support.

## Tech Stack
- React + Vite
- Tailwind CSS
- Chrome Extension Manifest V3

## Setup & Build

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Build the Extension:**
   ```bash
   npm run build
   ```
   The output will be in the `dist` folder.

3. **Load in Chrome:**
   - Open specific browser used for development (Chrome/Edge/Brave).
   - Go to `chrome://extensions`.
   - Enable "Developer mode" (top right).
   - Click "Load unpacked".
   - Select the `dist` folder from this project.

## Development

- Run `npm run build` after making changes.
- For watch mode (auto-rebuild):
  ```bash
  npm run build -- --watch
  ```
  Note: You may need to reload the extension in `chrome://extensions` or reload the page to see changes.

## Structure
- `src/popup`: UI components (React).
- `src/background`: Background service worker.
- `src/content`: Content scripts.
- `src/scrapers`: Site-specific scraping logic.
