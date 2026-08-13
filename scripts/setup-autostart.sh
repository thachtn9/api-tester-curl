#!/bin/bash

# Script to setup Linux Auto-start Systemd Service and Dedicated URL Mapping

PROJECT_DIR="/home/thachtn9/data/THACH/SCRIPT/api-tester-curl"
SERVICE_NAME="api-tester.service"
USER_SYSTEMD_DIR="$HOME/.config/systemd/user"

echo "===================================================="
echo "🛠️  Setting up REST API Studio Auto-start & Domain..."
echo "===================================================="

# 1. Build production bundle
cd "$PROJECT_DIR" || exit 1
echo "📦 Building production frontend bundle..."
npm run build

# 2. Create Systemd User Service (No Sudo Needed)
mkdir -p "$USER_SYSTEMD_DIR"

cat <<EOF > "$USER_SYSTEMD_DIR/$SERVICE_NAME"
[Unit]
Description=REST API Studio Auto-start Service
After=network.target

[Service]
Type=simple
WorkingDirectory=$PROJECT_DIR
ExecStart=$(which node) $PROJECT_DIR/server.js
Restart=always
RestartSec=5
Environment=PORT=5000
Environment=HOST=0.0.0.0

[Install]
WantedBy=default.target
EOF

# 3. Enable and start Systemd User Service
echo "⚡ Enabling & starting systemd service..."
systemctl --user daemon-reload
systemctl --user enable "$SERVICE_NAME"
systemctl --user restart "$SERVICE_NAME"

echo "===================================================="
echo "✅ AUTO-START SERVICE INSTALLED & STARTED!"
echo "👉 App runs live at: http://localhost:5000"
echo ""
echo "🌐 To map clean URL 'http://api-tester.thachtn9.com' (NO PORT NEEDED), run these 2 commands once:"
echo "   1. Map domain:  echo '127.0.0.1 api-tester.thachtn9.com' | sudo tee -a /etc/hosts"
echo "   2. Forward 80:  sudo iptables -t nat -A OUTPUT -p tcp -o lo --dport 80 -j REDIRECT --to-port 5000"
echo "===================================================="
