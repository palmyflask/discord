![Guild release roadmap](assets/guild-roadmap.webp)

![Guild](assets/guild.gif)

# Guild

> ## 🌐 Website: https://palmyflask.github.io/discord/
>
> **Visit Guild online at [palmyflask.github.io/discord](https://palmyflask.github.io/discord/)**

[![Website](https://img.shields.io/badge/Website-palmyflask.github.io%2Fdiscord-5865f2)](https://palmyflask.github.io/discord/)
[![Latest release](https://img.shields.io/github/v/release/palmyflask/discord?label=Latest%20release)](https://github.com/palmyflask/discord/releases/latest)
[![All releases](https://img.shields.io/badge/Releases-download-2ea44f)](https://github.com/palmyflask/discord/releases)

| | |
| --- | --- |
| 🌐 **Website** | **https://palmyflask.github.io/discord/** |
| ⬇️ **Download (latest release)** | https://github.com/palmyflask/discord/releases/latest |
| 📦 **All releases** | https://github.com/palmyflask/discord/releases |
| 💻 **Repository** | https://github.com/palmyflask/discord |
| 👤 **Owner** | **Jayden Imel** |
| ✉️ **Contact** | [palmyflask@outlook.com](mailto:palmyflask@outlook.com) |

Guild is a real-time community chat MVP with a responsive website, an installable web app, and Electron desktop builds for Windows, macOS, and Linux. It includes account registration/sign-in, shared text channels, channel creation, persistent messages, and live updates. It is an independent project and is not affiliated with Discord.

## Run the website and chat server

Requires Node.js 22 or newer.

```sh
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000). A `#general` channel is ready when you sign up. The SQLite database is stored at `data/guild.sqlite` by default; set `DATABASE_PATH` to use another persistent location. Set `PORT` to change the listening port.

For an internet-facing deployment, run the server behind HTTPS and a reverse proxy that supports WebSocket upgrades. Keep the SQLite file on persistent storage. The server sets secure session cookies when `NODE_ENV=production`. If TLS terminates at the reverse proxy, set `TRUST_PROXY=1`.

See [`config/.env.example`](config/.env.example) for example environment settings and [`docs/deployment.md`](docs/deployment.md) for the full deployment guide.

## Desktop builds

**Download desktop builds from the [latest release](https://github.com/palmyflask/discord/releases/latest), or browse [all releases](https://github.com/palmyflask/discord/releases).**

The desktop app is a lightweight Electron shell around the hosted Guild website. On first launch, it asks for your Guild server address and saves it on that computer. Set `GUILD_SERVER_URL` at launch to override the saved address. Public servers should use HTTPS.

Install the desktop build tools once with `npm ci --prefix desktop`. To run the desktop client locally against the server above:

```sh
npm ci --prefix desktop
GUILD_SERVER_URL=http://localhost:3000 npm run desktop
```

Desktop installers are written to `release/`. Windows, macOS, and Linux packaging should be built on their respective operating systems.

```sh
npm run package:win
npm run package:mac
npm run package:linux
```

The GitHub Actions workflow packages all three platforms and uploads each result as a workflow artifact when manually run or when a `v*` tag is pushed. macOS distribution outside local use may additionally require Apple code signing and notarization.

The website can be installed from supported browsers as a PWA. Desktop installers are not self-hosting: they connect to the configured Guild server.

## Repository structure

| Folder | Contents |
| --- | --- |
| [`src/`](src/) | Express + Socket.IO chat server (`src/server.js`) |
| [`public/`](public/) | Browser client and installable PWA served by the server |
| [`desktop/`](desktop/) | Electron desktop app for Windows, macOS, and Linux |
| [`website/`](website/) | Static project website published to https://palmyflask.github.io/discord/ |
| [`docs/`](docs/) | [Architecture](docs/architecture.md), [API](docs/api.md), [development](docs/development.md), and [deployment](docs/deployment.md) guides |
| [`assets/`](assets/) | Logo, social preview artwork, and brand tokens |
| [`scripts/`](scripts/) | Repository layout check and server health check |
| [`config/`](config/) | Example environment settings and shared app configuration |
| [`test/`](test/) | Automated tests (Node's built-in test runner) |
| [`.github/`](.github/) | GitHub Actions workflows, Dependabot, and issue / pull request templates |

Verify the layout at any time with:

```sh
node scripts/check-repo.mjs
```

## Documentation

- 🌐 Website: https://palmyflask.github.io/discord/
- 🏗️ [Architecture](docs/architecture.md)
- 🔌 [API reference](docs/api.md)
- 🛠️ [Development guide](docs/development.md)
- 🚀 [Deployment guide](docs/deployment.md)
- ⬇️ [Latest release](https://github.com/palmyflask/discord/releases/latest) · [All releases](https://github.com/palmyflask/discord/releases)

## Tests

```sh
npm test
```

## Owner and contact

Guild is owned and maintained by **Jayden Imel**.

- ✉️ Email: [palmyflask@outlook.com](mailto:palmyflask@outlook.com)
- 🌐 Website: https://palmyflask.github.io/discord/
- 💻 GitHub: [@palmyflask](https://github.com/palmyflask)
- ⬇️ Releases: https://github.com/palmyflask/discord/releases/latest
