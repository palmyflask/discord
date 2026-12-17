# Guild

Guild is a real-time community chat MVP with a responsive website, an installable web app, and Electron desktop builds for Windows, macOS, and Linux. It includes account registration/sign-in, shared text channels, channel creation, persistent messages, and live updates. It is an independent project and is not affiliated with Discord.

## Run the website and chat server

Requires Node.js 22 or newer.

```sh
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000). A `#general` channel is ready when you sign up. The SQLite database is stored at `data/guild.sqlite` by default; set `DATABASE_PATH` to use another persistent location. Set `PORT` to change the listening port.

For an internet-facing deployment, run the server behind HTTPS and a reverse proxy that supports WebSocket upgrades. Keep the SQLite file on persistent storage. The server sets secure session cookies when `NODE_ENV=production`. If TLS terminates at the reverse proxy, set `TRUST_PROXY=1`.

## Desktop builds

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

## Tests

```sh
npm test
```
