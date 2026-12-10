#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Installing Conky and Montserrat font..."
sudo apt update
sudo apt install -y conky-all fonts-montserrat

FONT_DIR="$HOME/.local/share/fonts"
mkdir -p "$FONT_DIR"
if [[ ! -f "$FONT_DIR/Electroharmonix.otf" ]]; then
    echo "Downloading Electroharmonix font..."
    TMP_ZIP="$(mktemp --suffix=.zip)"
    curl -fSL -o "$TMP_ZIP" "https://dl.dafont.com/dl/?f=electroharmonix"
    unzip -o "$TMP_ZIP" -d "$FONT_DIR"
    rm -f "$TMP_ZIP"
fi
fc-cache -f "$FONT_DIR"

echo "Installing Conky Mond configuration..."
mkdir -p "$HOME/.config/conky" "$HOME/.config/systemd/user" "$HOME/.config/autostart"

cp "$SCRIPT_DIR/mond.conf" "$HOME/.config/conky/mond.conf"
cp "$SCRIPT_DIR/start-conky.sh" "$HOME/.config/conky/start-conky.sh"
cp "$SCRIPT_DIR/watch-unlock.sh" "$HOME/.config/conky/watch-unlock.sh"
chmod +x "$HOME/.config/conky/start-conky.sh" "$HOME/.config/conky/watch-unlock.sh"

sed "s|/home/aiyu|$HOME|g" "$SCRIPT_DIR/conky-mond.service" > "$HOME/.config/systemd/user/conky-mond.service"
sed "s|/home/aiyu|$HOME|g" "$SCRIPT_DIR/conky-mond-watch.service" > "$HOME/.config/systemd/user/conky-mond-watch.service"
cp "$SCRIPT_DIR/conky-mond.desktop" "$HOME/.config/autostart/conky-mond.desktop"

systemctl --user daemon-reload
systemctl --user enable --now conky-mond.service conky-mond-watch.service
systemctl --user restart conky-mond.service conky-mond-watch.service

echo "Done. Conky Mond widget is running."
