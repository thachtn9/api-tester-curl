#!/bin/bash

# Script to setup Linux Auto-start Systemd Service and Dedicated URL Mapping

PROJECT_DIR="/home/thachtn9/data/THACH/SCRIPT/api-tester-curl"
SERVICE_NAME="api-tester.service"
USER_SYSTEMD_DIR="$HOME/.config/systemd/user"

echo "===================================================="
echo "🛠️  Setting up REST API Studio Auto-start & Domain..."
echo "===================================================="

# 1. Build frontend bundle if dist does not exist
cd "$PROJECT_DIR" || exit 1
echo "📦 Building production frontend bundle..."
npm run build

# 2. Add domain mapping to /etc/hosts if not already added
if ! grep -q "api-tester.local" /etc/hosts; then
  echo "🌐 Adding dedicated domain mapping to /etc/hosts (requires sudo password if prompted)..."
  echo "127.0.0.1 api-tester.local" | sudo tee -a /etc/hosts > /dev/null
fi

# 3. Create Systemd User Service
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

# 4. Enable and start Systemd Service
echo "⚡ Enabling & starting systemd service..."
systemctl --user daemon-reload
systemctl --user enable "$SERVICE_NAME"
systemctl --user restart "$SERVICE_NAME"

# Enable lingering so service starts even before graphical login if needed
loginctl enable-linger "$USER" 2>/dev/null || true

echo "===================================================="
echo "✅ SETUP COMPLETE!"
echo "👉 App is now running automatically in the background!"
echo "👉 Dedicated URL: http://api-tester.local:5000"
echo "👉 Local Access:  http://localhost:5000"
echo "👉 Status check:  systemctl --user status $SERVICE_NAME"
echo "===================================================="
