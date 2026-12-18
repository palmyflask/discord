# Deployment

Guild has three deployable pieces: the chat server, the static website, and
the desktop app. They are released independently.

- Website: https://palmyflask.github.io/discord/
- Releases: https://github.com/palmyflask/discord/releases
- Latest release: https://github.com/palmyflask/discord/releases/latest
- Owner: Jayden Imel — palmyflask@outlook.com

## Chat server

Requirements: Node.js 22 or newer.

```bash
npm ci --omit=dev
NODE_ENV=production PORT=3000 DATABASE_PATH=data/guild.sqlite npm start
```

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP and WebSocket server listens on. |
| `DATABASE_PATH` | `data/guild.sqlite` | SQLite database file. Keep this on persistent disk. |
| `NODE_ENV` | _(unset)_ | Set to `production` in production so session cookies are marked secure. |
| `TRUST_PROXY` | _(unset)_ | Set to `1` when TLS terminates at a reverse proxy such as Caddy or nginx. |

Copy [`config/.env.example`](../config/.env.example) as a starting point.
Never commit a real `.env` file or the `data/` directory.

### Behind HTTPS

Put the server behind an HTTPS reverse proxy, forward WebSocket upgrades to
the app port, set `NODE_ENV=production` and `TRUST_PROXY=1`, and verify with:

```bash
BASE_URL=https://your-server.example node scripts/health-check.mjs
```

### Backups

Stop the server (or use SQLite's online backup) and copy the file named by
`DATABASE_PATH`. Restoring is copying that file back before starting again.

## Website (GitHub Pages)

The contents of `website/` are published to
https://palmyflask.github.io/discord/ by the GitHub Pages workflow in
`.github/workflows/`. Merging website changes to `main` republishes the site.

## Desktop app

Download desktop builds from GitHub Releases:
https://github.com/palmyflask/discord/releases/latest
(all releases: https://github.com/palmyflask/discord/releases)

The GitHub Actions workflow packages the Electron app in `desktop/` for
Windows, macOS, and Linux and uploads each result as a workflow artifact
when manually run or when a `v*` tag is pushed. Installers are written to
`release/` when packaging locally. On first launch the app asks for the
Guild server address and saves it; set `GUILD_SERVER_URL` to override the
saved address. Public servers should use HTTPS. macOS distribution outside
local use may additionally require Apple code signing and notarization.

## Release checklist

1. Run `npm test` and `node scripts/check-repo.mjs`.
2. Confirm the website loads at https://palmyflask.github.io/discord/
3. Confirm the new release appears at
   https://github.com/palmyflask/discord/releases/latest
4. Smoke-test registration, login, channel creation, and messaging.
