# CLAUDE.md

This file provides guidance for AI assistants (including Claude Code) working in this repository.

## Project Overview

**SpeedReader** is a Progressive Web App (PWA) for speed reading using the RSVP (Rapid Serial Visual Presentation) technique. It displays one word at a time with the central letter highlighted in red to help the eye fixate quickly.

Key features:
- Adjustable reading speed: 100–1200 WPM
- Adjustable font size: 24–96px
- File import: TXT, PDF, DOCX
- Text paste and URL extraction
- Dark/light theme
- Reading statistics (sessions, words, time, average WPM)
- Bookmarks/progress saving via localStorage
- Installable as PWA on iOS and Android

## Repository Structure

```
Claude/
├── CLAUDE.md              # AI assistant guidance (this file)
├── index.html             # Single-page app entry point
├── manifest.json          # PWA manifest
├── sw.js                  # Service worker for offline caching
├── css/
│   └── style.css          # All styles, dark/light themes via CSS variables
├── js/
│   ├── storage.js         # localStorage wrapper (prefs, stats, sessions)
│   ├── reader.js          # RSVP engine (word timing, ORP highlight, playback)
│   ├── fileloader.js      # File parsing (TXT, PDF via pdf.js, DOCX via mammoth.js)
│   └── app.js             # Main controller — wires UI, reader, storage
└── assets/
    ├── icon-192.svg       # App icon 192x192
    └── icon-512.svg       # App icon 512x512
```

## Architecture

- **No build step** — vanilla HTML/CSS/JS, no bundler or framework
- **Module pattern** — each JS file exposes a global object (`Storage`, `Reader`, `FileLoader`) via IIFE
- **External CDN dependencies** (loaded in `index.html`):
  - [pdf.js](https://mozilla.github.io/pdf.js/) — PDF text extraction
  - [mammoth.js](https://github.com/mwilliamson/mammoth.js/) — DOCX text extraction
- **Theming** — CSS custom properties toggled via `data-theme` attribute on `<body>`
- **Persistence** — all state stored in `localStorage` (preferences, stats, saved sessions)

## Development Workflow

### Running Locally

Serve with any static file server:
```bash
# Python
python3 -m http.server 8000

# Node.js (npx)
npx serve .

# PHP
php -S localhost:8000
```
Then open `http://localhost:8000` in a browser.

### Branch Conventions

- **Main branch**: `main`
- **Feature branches**: `feature/`, `fix/`, `docs/` prefixes
- Claude Code branches: `claude/<description>-<session-id>`

### Commit Messages

- Use imperative mood (e.g. "Add", "Fix", "Update", "Remove")
- Keep subject line under 72 characters

### Git Operations

- Push with: `git push -u origin <branch-name>`
- Fetch specific branches: `git fetch origin <branch-name>`
- On network failures, retry up to 4 times with exponential backoff

## Key Conventions

- **No build tools** — keep the project as vanilla JS; avoid introducing bundlers unless truly necessary
- **Single-page architecture** — all UI panels toggled via `display: none/block`
- **Mobile-first** — all CSS is responsive, optimized for iPhone use
- **Keep it simple** — avoid over-engineering; prefer editing existing files over creating new ones
- **Do not commit** secrets, credentials, or `.env` files

## Keyboard Shortcuts (Reader Mode)

| Key | Action |
|-----|--------|
| Space | Play / Pause |
| Left Arrow | Previous word |
| Right Arrow | Next word |
| Up Arrow | Increase speed (+25 WPM) |
| Down Arrow | Decrease speed (-25 WPM) |
| R | Restart |
| B | Save bookmark |
