#!/usr/bin/env bash
# Redeploys the frontend on the VPS: pull latest code, build, restart the
# systemd service. No standalone bundle to assemble — `next start` serves
# .next/static and public/ directly from the project directory, so there's
# nothing to manually copy on every rebuild.
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "==> Pulling latest code"
git pull

echo "==> Installing dependencies"
npm ci

echo "==> Building"
npm run build

echo "==> Restarting service"
sudo systemctl restart caleb-frontend

echo "==> Checking health"
sleep 2
curl -sf http://127.0.0.1:3000 > /dev/null && echo "OK" || {
    echo "Health check failed — check: sudo journalctl -u caleb-frontend -n 50"
    exit 1
}

echo "==> Done"
