# API reference

The Guild server (`src/server.js`) exposes a small JSON HTTP API plus a
Socket.IO channel for live updates. The browser client in `public/` and the
desktop app in `desktop/` both use this API.

Base URL examples below assume a local server at `http://localhost:3000`.
Authentication uses an HTTP-only session cookie set by the register and
login endpoints, so API clients must keep and resend cookies.

## Authentication

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account and start a session. |
| `POST` | `/api/auth/login` | Sign in and start a session. |
| `POST` | `/api/auth/logout` | End the current session. |
| `GET` | `/api/me` | Return the signed-in user, or an error when signed out. |

## Channels

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/channels` | List channels for the signed-in user. |
| `POST` | `/api/channels` | Create a channel. |

## Messages

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/messages` | Load recent messages for a channel. |
| `POST` | `/api/messages` | Send a message to a channel. |

## Real-time updates (Socket.IO)

- Connect to the same origin as the HTTP API, with the session cookie.
- Emit `join-channel` with the channel ID to receive that channel's live
  message events.
- Messages sent through `POST /api/messages` are broadcast to everyone who
  has joined the channel room.

## Example

```bash
# Register (saves the session cookie to cookies.txt)
curl -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"username":"jayden","password":"change-me"}' \
  http://localhost:3000/api/auth/register

# Who am I?
curl -b cookies.txt http://localhost:3000/api/me

# List channels
curl -b cookies.txt http://localhost:3000/api/channels
```

## Notes for client developers

- Treat non-2xx responses as errors and show the server's message.
- Re-join the current channel room after a Socket.IO reconnect.
- Never store passwords in client code; only the session cookie is needed.

Questions: Jayden Imel — palmyflask@outlook.com
Website: https://palmyflask.github.io/discord/
Releases: https://github.com/palmyflask/discord/releases
