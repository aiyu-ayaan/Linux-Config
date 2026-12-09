#!/usr/bin/env bash
# Registers the native-messaging host with Chrome and Chromium. The extension itself is loaded by hand once:
# chrome://extensions, Developer mode on, Load unpacked, pick this folder's extension/ directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
id=$(cat "$here/extension-id.txt") # fixed by the "key" in extension/manifest.json
chmod +x "$here/host/media_bridge.py"
for dir in ~/.config/google-chrome ~/.config/chromium; do
    [ -d "$dir" ] || continue
    mkdir -p "$dir/NativeMessagingHosts"
    cat > "$dir/NativeMessagingHosts/com.aiyu.media_bridge.json" <<JSON
{
  "name": "com.aiyu.media_bridge",
  "description": "Publishes Chrome media tabs as MPRIS players",
  "path": "$here/host/media_bridge.py",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$id/"]
}
JSON
    echo "host registered: $dir/NativeMessagingHosts/com.aiyu.media_bridge.json"
done
echo "now load $here/extension in chrome://extensions (Developer mode, Load unpacked); expected id $id"
