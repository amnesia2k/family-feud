# Deploying to the shared server

This follows the bridgepay-server setup: GitHub Actions builds the Docker image, copies it to the server over SSH, and restarts it with `docker compose`. The difference is that it deploys as **`ola`** into `/var/ola/family-feud`, not as root into `/var/www`.

| | bridgepay-server | family-feud |
| --- | --- | --- |
| SSH user | root | `ola` |
| Folder on server | `/var/www/api` | `/var/ola/family-feud` |
| Compose project | `api` / `staging` | `family-feud` |
| Port (host network) | 3300 / 3301 | **3010** (loopback only) |
| Data | none | Docker volume `family-feud-data` (SQLite) |

## One-time setup

### 1. Put this project on GitHub

```sh
git remote add origin git@github.com:<you>/family-feud.git
git add -A && git commit -m "Initial game"
git push -u origin master
```

### 2. Prepare the server (as `ola`)

```sh
ssh ola@SERVER_IP

# ola must be able to run docker without sudo (needs root/sudo once):
groups | grep -q docker || sudo usermod -aG docker ola   # then log out and back in

mkdir -p /var/ola/family-feud
nano /var/ola/family-feud/.env      # contents below
```

`/var/ola/family-feud/.env`:

```env
PORT=3010
PUBLIC_URL=https://YOUR-GAME-DOMAIN
```

`PUBLIC_URL` is the address phones open. The QR code on the board uses it.

### 3. Let GitHub Actions log in as `ola`

On your own computer, create a deploy key and authorize it for `ola`:

```sh
ssh-keygen -t ed25519 -f family-feud-deploy -N "" -C "family-feud deploy"
ssh-copy-id -i family-feud-deploy.pub ola@SERVER_IP
```

In the GitHub repo, open **Settings → Secrets and variables → Actions** and add:

| Secret | Value |
| --- | --- |
| `SSH_PRIVATE_KEY` | contents of `family-feud-deploy` (the private key) |
| `SSH_HOST` | the server IP |
| `SSH_USER` | `ola` |

### 4. Expose it with ngrok

The container listens on `127.0.0.1:3010` only, so it's reachable through ngrok and not through the server's public IP. Pick one option.

**A. The ngrok agent already on the server.** Add an endpoint for this game to the ngrok config and restart the agent:

```yaml
endpoints:
  - name: family-feud
    url: https://YOUR-GAME-DOMAIN
    upstream:
      url: http://localhost:3010
```

**B. ngrok as a container from this repo.** Add to `.env`:

```env
COMPOSE_PROFILES=ngrok
NGROK_AUTHTOKEN=your-authtoken
NGROK_DOMAIN=YOUR-GAME-DOMAIN
```

Either way, use a **fixed** ngrok domain so `PUBLIC_URL` and the QR code stay correct. The free ngrok plan includes one static domain; if bridgepay already uses it, the game needs a second domain (paid plan) or its own account. Free ngrok also shows a one-time "Visit site" warning on each phone.

## Deploying

Push to `master`. The workflow (`.github/workflows/deploy.yml`):

1. Runs typecheck, lint, and the test suite. A failure stops the deploy.
2. Builds the image and copies it to `/var/ola/family-feud` with `docker-compose.yml`.
3. Loads it and runs `docker compose -p family-feud up -d --force-recreate`.
4. Waits for `/healthz` and prints the container logs if it doesn't come up.
5. Prunes dangling images.

You can also trigger it by hand from the **Actions** tab (`workflow_dispatch`). Room data lives in the `family-feud-data` volume, so deploys don't wipe games or question packs.

**Manual alternative:** clone the repo into `/var/ola/family-feud` on the server and run `./deploy.sh`, the same approach as bridgepay's `deploy.sh`.

## Day-to-day commands (on the server, as `ola`)

```sh
cd /var/ola/family-feud
docker compose -p family-feud ps                 # status
docker compose -p family-feud logs -f game       # logs
docker compose -p family-feud restart game       # restart
curl -s http://127.0.0.1:3010/healthz            # should print ok

# Back up rooms and packs
docker run --rm -v family-feud-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/family-feud-data-$(date +%F).tgz -C /data .
```

Run **one** container only. Each room's state lives in a single process.
