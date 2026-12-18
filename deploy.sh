#!/bin/bash
set -e

echo "Memulai deployment Portal Pegawai..."
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

git pull origin main
docker compose down
docker compose up -d --build
docker image prune -f

echo "Deployment Portal Pegawai selesai."
docker compose ps
