#!/usr/bin/env bash
# install or update on ubuntu / debian. run from the cloned repo:
#   sudo bash scripts/deploy-ubuntu.sh
# safe to run again after git pull.
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "run with sudo: sudo bash scripts/deploy-ubuntu.sh"
  exit 1
fi

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="${SUDO_USER:-$(stat -c %U "$REPO")}"
DATA_DIR=/var/lib/libsystem
ENV_FILE=/etc/libsystem.env

echo "[deploy] packages..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y nginx python3 python3-venv python3-pip curl ca-certificates

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  echo "[deploy] node 22..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo "[deploy] frontend build..."
sudo -u "$APP_USER" bash -c "cd '$REPO/frontend' && npm ci && NODE_OPTIONS=--max-old-space-size=900 npm run build"

echo "[deploy] python env..."
sudo -u "$APP_USER" bash -c "python3 -m venv '$REPO/.venv' && '$REPO/.venv/bin/pip' install -q -r '$REPO/backend/requirements.txt'"

mkdir -p "$DATA_DIR"
chown -R "$APP_USER" "$DATA_DIR"

# settings live outside the repo, an existing file is kept
if [ ! -f "$ENV_FILE" ]; then
  cat > "$ENV_FILE" <<EOF
HOST=127.0.0.1
PORT=4000
LIBHUB_DATA_DIR=$DATA_DIR
LIBHUB_STORAGE_DIR=$DATA_DIR
DJANGO_API_ORIGIN=http://127.0.0.1:8000
DJANGO_DEBUG=false
DJANGO_SECRET_KEY=$(head -c 48 /dev/urandom | base64 | tr -d '/+=\n')
LIBHUB_ADMIN_PASSWORD=qwerty123
EOF
  chmod 600 "$ENV_FILE"
fi

echo "[deploy] django migrate..."
sudo -u "$APP_USER" bash -c "set -a; . '$ENV_FILE'; set +a; cd '$REPO/backend' && '$REPO/.venv/bin/python' manage.py migrate --noinput"

NODE_BIN="$(command -v node)"

cat > /etc/systemd/system/libsystem-api.service <<EOF
[Unit]
Description=libsystem api
After=network.target

[Service]
User=$APP_USER
WorkingDirectory=$REPO/backend
EnvironmentFile=$ENV_FILE
ExecStart=$NODE_BIN server.js
Restart=always

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/libsystem-django.service <<EOF
[Unit]
Description=libsystem django
After=network.target

[Service]
User=$APP_USER
WorkingDirectory=$REPO/backend
EnvironmentFile=$ENV_FILE
ExecStart=$REPO/.venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 2 --timeout 120
Restart=always

[Install]
WantedBy=multi-user.target
EOF

# login attempts are limited, uploads can be big
cat > /etc/nginx/conf.d/libsystem-limits.conf <<'EOF'
limit_req_zone $binary_remote_addr zone=libsystem_login:10m rate=10r/m;
EOF

cat > /etc/nginx/sites-available/libsystem <<'EOF'
server {
    listen 80 default_server;
    server_name _;
    client_max_body_size 200m;

    location = /api/auth/login {
        limit_req zone=libsystem_login burst=5 nodelay;
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
    }

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
EOF
ln -sf /etc/nginx/sites-available/libsystem /etc/nginx/sites-enabled/libsystem
rm -f /etc/nginx/sites-enabled/default

systemctl daemon-reload
systemctl enable --now libsystem-django libsystem-api
systemctl restart libsystem-django libsystem-api
nginx -t
systemctl reload nginx

sleep 2
if curl -fsS http://127.0.0.1:4000/api/health >/dev/null; then
  echo "[deploy] ok: http://$(hostname -I | awk '{print $1}')/"
  echo "[deploy] admin login: admin, password is LIBHUB_ADMIN_PASSWORD in $ENV_FILE"
else
  echo "[deploy] api did not answer, see: journalctl -u libsystem-api -n 50"
  exit 1
fi
