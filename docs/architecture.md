# Architecture

Guild is a small, self-hostable, Discord-style chat app. It is intentionally
kept as one Node.js service plus static clients, so it can run on a single
small host without a separate build pipeline.

- Website: https://palmyflask.github.io/discord/
- Releases: https://github.com/palmyflask/discord/releases
- Latest release: https://github.com/palmyflask/discord/releases/latest
- Owner: Jayden Imel — palmyflask@outlook.com

## Components

| Folder | What it contains |
| --- | --- |
| `src/` | The Express + Socket.IO server (`src/server.js`), including auth, channels, messages, and SQLite persistence. |
| `public/` | The browser client and installable PWA served by the server. |
| `desktop/` | The Electron desktop app (`desktop/main.cjs`) and its first-run setup screen. |
| `website/` | The static project website published with GitHub Pages. |
| `docs/` | Architecture, API, development, and deployment documentation. |
| `assets/` | Brand assets: logo, social preview artwork, and brand tokens. |
| `scripts/` | Repository checks and a health check for a running server. |
| `config/` | Example environment settings and the shared app configuration. |
| `test/` | Node's built-in test runner suite for the server. |
| `.github/` | GitHub Actions workflows, Dependabot, and issue / pull request templates. |

## How a message flows

1. A user registers or signs in through the browser or desktop client.
2. The server stores the account, channels, and messages in SQLite.
3. The client loads channels and recent messages over the HTTP API.
4. The client joins a channel room over Socket.IO for live updates.
5. New messages are saved by the server and broadcast to the room.

## Persistence and configuration

Accounts, channels, and messages live in the SQLite database file named by
`DATABASE_PATH` (default `data/guild.sqlite`). That directory is runtime data
and is not committed to git. See [`config/.env.example`](../config/.env.example)
for every supported environment variable and
[`deployment.md`](deployment.md) for hosting notes.

## Design choices

- **No frontend build step.** `public/` is plain HTML, CSS, and JavaScript,
  which keeps deployment and debugging simple.
- **One process.** HTTP, WebSockets, and static files are served together,
  so a single `npm start` runs the whole app.
- **Desktop as a shell.** The Electron app points at a Guild server the user
  chooses, instead of embedding a second copy of the backend.
