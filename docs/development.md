# Development

## Prerequisites

- Node.js 22 or newer (the server uses the built-in `node:sqlite` module)
- npm
- Git

## Run the server locally

```bash
git clone https://github.com/palmyflask/discord.git
cd discord
npm ci
npm start
```

Then open http://localhost:3000, register an account, and start chatting.
A `#general` channel is ready when you sign up.

Useful environment variables while developing:

```bash
PORT=3001 DATABASE_PATH=data/dev.sqlite npm start
```

See [`config/.env.example`](../config/.env.example) for all supported settings.

## Run the tests

```bash
npm test
```

Tests live in `test/` and use Node's built-in test runner.

## Check the repository structure

```bash
node scripts/check-repo.mjs
```

This verifies that every top-level project folder exists and contains real
files, and prints a file count for each folder.

## Health-check a running server

```bash
BASE_URL=http://localhost:3000 node scripts/health-check.mjs
```

## Work on the desktop app

```bash
npm ci --prefix desktop
GUILD_SERVER_URL=http://localhost:3000 npm run desktop
```

The desktop app is an Electron shell around a Guild server. On first launch
it asks for the server address and saves it; `GUILD_SERVER_URL` overrides the
saved address. Point it at your local server while developing.

Package installers with `npm run package:win`, `npm run package:mac`, or
`npm run package:linux` on the matching operating system, or download builds
from https://github.com/palmyflask/discord/releases/latest

## Work on the website

The static site in `website/` is published to
https://palmyflask.github.io/discord/ by GitHub Pages. Edit the HTML, CSS,
and JavaScript there directly; there is no build step.

## Project layout

- `src/` — server code
- `public/` — browser client / PWA
- `desktop/` — Electron app
- `website/` — GitHub Pages site
- `docs/` — documentation
- `assets/` — brand assets
- `scripts/` — maintenance and check scripts
- `config/` — example configuration
- `test/` — automated tests
- `.github/` — workflows and templates

## Before opening a pull request

1. Run `npm test`.
2. Run `node scripts/check-repo.mjs`.
3. Keep runtime data (`data/`, `.env`, `node_modules/`) out of git.
4. Describe what changed and how you verified it.

Questions: Jayden Imel — palmyflask@outlook.com
Website: https://palmyflask.github.io/discord/
Releases: https://github.com/palmyflask/discord/releases
