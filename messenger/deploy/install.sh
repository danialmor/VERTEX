#!/usr/bin/env bash
# VERTEX · III — Messenger: one-command Mattermost install on a fresh Ubuntu 22.04/24.04 VPS (2 GB RAM minimum).
# Usage (as root):  curl -fsSL https://raw.githubusercontent.com/danialmor/VERTEX/main/messenger/deploy/install.sh | bash
# Optional:         DOMAIN=chat.example.com bash install.sh   (without DOMAIN it uses <server-ip>.sslip.io, free HTTPS)
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
DOMAIN=${DOMAIN:-${IP//./-}.sslip.io}
DIR=/opt/vertex-messenger
echo "== VERTEX Messenger → https://$DOMAIN"
if ! command -v docker >/dev/null; then curl -fsSL https://get.docker.com | sh; fi
# swap helps on 2 GB machines
if [ ! -f /swapfile ] && [ "$(free -m | awk '/Mem:/{print $2}')" -lt 3500 ]; then fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; fi
mkdir -p $DIR/{db,config,data,logs,plugins,client-plugins,bleve,caddy}
chown -R 2000:2000 $DIR/{config,data,logs,plugins,client-plugins,bleve}
PW_FILE=$DIR/.dbpass; [ -f $PW_FILE ] || openssl rand -hex 16 > $PW_FILE; chmod 600 $PW_FILE; PW=$(cat $PW_FILE)
cat > $DIR/docker-compose.yml <<YML
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment: { POSTGRES_USER: mm, POSTGRES_PASSWORD: "$PW", POSTGRES_DB: mattermost }
    volumes: [ "./db:/var/lib/postgresql/data" ]
  app:
    image: mattermost/mattermost-team-edition:latest
    restart: unless-stopped
    depends_on: [ db ]
    environment:
      TZ: Asia/Tehran
      MM_SQLSETTINGS_DRIVERNAME: postgres
      MM_SQLSETTINGS_DATASOURCE: "postgres://mm:$PW@db:5432/mattermost?sslmode=disable&connect_timeout=10"
      MM_SERVICESETTINGS_SITEURL: "https://$DOMAIN"
      MM_LOCALIZATIONSETTINGS_DEFAULTSERVERLOCALE: fa
      MM_LOCALIZATIONSETTINGS_DEFAULTCLIENTLOCALE: fa
      MM_SERVICESETTINGS_ALLOWCORSFROM: "https://danialmor.github.io"
      MM_SERVICESETTINGS_ALLOWEDUNTRUSTEDINTERNALCONNECTIONS: ""
    volumes:
      - ./config:/mattermost/config
      - ./data:/mattermost/data
      - ./logs:/mattermost/logs
      - ./plugins:/mattermost/plugins
      - ./client-plugins:/mattermost/client/plugins
      - ./bleve:/mattermost/bleve-indexes
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: [ "80:80", "443:443" ]
    command: caddy reverse-proxy --from $DOMAIN --to app:8065
    volumes: [ "./caddy:/data" ]
YML
cd $DIR && docker compose pull && docker compose up -d
echo "Waiting for Mattermost…"; for i in $(seq 1 60); do curl -fsS -o /dev/null https://$DOMAIN/api/v4/system/ping && break; sleep 5; done
echo
echo "== DONE. Open https://$DOMAIN on your iPad and create the first account (it becomes the system admin)."
echo "== Then put this address in VERTEX control panel → III — Messenger."
