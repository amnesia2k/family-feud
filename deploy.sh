# DISABLED: commented out with .github/workflows/deploy.yml. The app now runs
# on Convex and will move to Vercel (D3); this VPS deploy no longer applies.
# Running this file does nothing.

# #!/bin/bash
# # Manual deploy on the server (the GitHub workflow is the usual route).
# # Run as ola from a git clone of this repo:  ./deploy.sh [dir] [branch]
# set -e
#
# TARGET_DIR=${1:-"/var/ola/family-feud"}
# BRANCH=${2:-"master"}
# PROJECT=family-feud
#
# echo "Deploying $BRANCH to $TARGET_DIR..."
# cd "$TARGET_DIR"
#
# if [ ! -f .env ]; then
#   echo "Missing $TARGET_DIR/.env. Copy .env.example and fill it in first." >&2
#   exit 1
# fi
#
# git fetch origin
# git checkout "$BRANCH"
# git pull origin "$BRANCH"
#
# echo "Building Docker image..."
# docker compose -p "$PROJECT" build
#
# echo "Starting containers..."
# docker compose -p "$PROJECT" up -d --force-recreate
#
# PORT=$(grep -E '^PORT=' .env | cut -d= -f2 || true)
# for i in $(seq 1 30); do
#   if curl -fsS "http://127.0.0.1:${PORT:-3010}/healthz" > /dev/null; then
#     echo "Deployed. Healthy on port ${PORT:-3010}."
#     exit 0
#   fi
#   sleep 2
# done
# echo "Not healthy yet. Check: docker compose -p $PROJECT logs --tail 50 game" >&2
# exit 1
