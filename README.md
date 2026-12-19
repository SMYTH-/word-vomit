# Word Vomit! — Railway edition

A mobile-first multiplayer comedy game, ported from the latest published Word Vomit site. The React client, 125 prompts, rules, word bank, room-code invitations and game modes are preserved. The server runs on Node.js 24 with SQLite. No ChatGPT authentication or Cloudflare binding is required. New rooms do not share data with the hosted ChatGPT version.

## Deploy from the Railway CLI

1. Extract this ZIP and open the word-vomit-railway folder in your terminal.
2. Confirm you're logged into the intended Railway account: `railway whoami`.
3. To deploy to a new project, run `railway up --new --name word-vomit`. Choose the intended workspace if prompted. Alternatively, use `railway init --name word-vomit` then `railway up` on an older CLI version.
4. In Railway, select the new app service (link it with `railway service` if needed). Attach a persistent volume with mount path `/data`, via the dashboard or `railway volume add --mount-path /data`. Railway sets RAILWAY_VOLUME_MOUNT_PATH automatically; the server uses it for its database. Set DATA_DIR=/data only if your environment doesn't provide the mount variable. Do this before inviting players: without the volume, redeploys can discard rooms.
5. Run `railway domain` to generate a shareable HTTPS URL. Share it with friends; each player enters the room code. The server listens on Railway's provided PORT. The Dockerfile builds the frontend and launches the server; /health is the health-check URL.
6. Inspect the deployment logs and test a game on three phones.

SQLite needs a single app replica with the persistent volume mounted. Rooms expire after 24 hours without updates. Railway compute and storage charges depend on your plan/usage. Do not put a Railway token in this project's source.

## Local development

With Node 24:

```sh
npm ci
npm run build
npm test
npm start
```

Visit http://localhost:3000. DATA_DIR can override the default ./data path; PORT can override 3000. For separate players testing locally, use separate browser profiles/private windows. The app intentionally does not copy data from the existing ChatGPT-hosted version.

## Deployment docs

- https://docs.railway.com/cli/up
- https://docs.railway.com/cli/volume
- https://docs.railway.com/cli/domain
