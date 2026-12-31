#!/bin/bash
# Sets up a fresh Ubuntu 24.04 (or Debian 12+) server. Run as root from the server folder:  deploy/setup.sh play.example.com
# Safe to run again: that is also how to update the program.
set -euo pipefail
NAME=${1:?Give the web address, such as play.example.com}; cd "$(dirname "$0")/.."
export DEBIAN_FRONTEND=noninteractive
apt-get update -q; apt-get install -yq caddy ufw unattended-upgrades curl ca-certificates gnupg
if ! node -e 'process.exit(+process.versions.node.split(".")[0]>=24?0:1)' 2>/dev/null; then
  install -d /etc/apt/keyrings; curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo 'deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main' > /etc/apt/sources.list.d/nodesource.list
  apt-get update -q; apt-get install -yq nodejs
fi
id chess >/dev/null 2>&1 || useradd --system --home-dir /var/lib/chess --shell /usr/sbin/nologin chess
install -d -o chess -g chess -m 700 /var/lib/chess /var/backups/chess
install -d /opt/chess; cp -r src deploy package.json package-lock.json /opt/chess/; (cd /opt/chess && npm ci --omit=dev --no-audit --no-fund)
cp deploy/chess.service deploy/chess-backup.service deploy/chess-backup.timer /etc/systemd/system/
sed "s/NAME/$NAME/" deploy/Caddyfile > /etc/caddy/Caddyfile
ufw allow OpenSSH; ufw allow 80/tcp; ufw allow 443; ufw --force enable
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades
systemctl daemon-reload; systemctl enable -q chess caddy chess-backup.timer; systemctl restart chess caddy; systemctl start chess-backup.timer
sleep 2; curl -fsS http://127.0.0.1:8787/health; echo; echo "Running. Check https://$NAME/health once the web address points here."
