#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-3000}"
CLOUDFLARED="${CLOUDFLARED:-$HOME/.local/bin/cloudflared}"

if [ ! -x "$CLOUDFLARED" ]; then
  if command -v cloudflared >/dev/null 2>&1; then
    CLOUDFLARED="$(command -v cloudflared)"
  else
    echo "Error: no se encontró cloudflared en $CLOUDFLARED ni en PATH."
    exit 1
  fi
fi

if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias..."
  npm install --legacy-peer-deps
fi

if [ ! -d "dist" ]; then
  echo "Compilando el juego para producción..."
  npm run build
fi

echo "Iniciando servidor de Metrópoli Imperial en el puerto $PORT..."
PORT="$PORT" NODE_ENV=production ./node_modules/.bin/tsx server.ts &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "Cerrando servidor..."
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

echo ""
echo "Abriendo túnel público de Cloudflare..."
echo "Comparte el enlace https://*.trycloudflare.com con tus amigos."
echo "Presiona Ctrl+C cuando terminen de jugar para apagar el servidor."
echo ""

"$CLOUDFLARED" tunnel --url "http://127.0.0.1:$PORT"
