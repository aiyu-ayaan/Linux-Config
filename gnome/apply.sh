#!/usr/bin/env bash
# Apply the GNOME desktop customisation (gsettings only, no root). Safe to re-run.
# Undo: see gnome/README.md. Wallpaper and the shared-drive mount are machine-specific and not set here.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
gs() { gsettings set "$@" || echo "skipped: $*"; }

# Helper scripts (Super+Ctrl+N / Super+Ctrl+W / Super+D)
mkdir -p ~/.local/bin
install -m755 "$here"/bin/ws-add "$here"/bin/ws-close "$here"/bin/toggle-desktop "$here"/bin/palette ~/.local/bin/

# Look
gs org.gnome.desktop.interface color-scheme prefer-dark
gs org.gnome.desktop.interface gtk-theme Adwaita-dark   # GTK3 apps (Nemo etc.) ignore color-scheme
gs org.gnome.desktop.interface icon-theme Papirus-Dark   # falls back to Adwaita if not installed
gs org.gnome.desktop.interface cursor-theme Bibata-Modern-Classic
gs org.gnome.desktop.interface show-battery-percentage true
gs org.gnome.desktop.interface enable-hot-corners true
gs org.gnome.desktop.wm.preferences button-layout 'appmenu:minimize,maximize,close'

# Workspaces: fixed count (ws-add / ws-close change it), switching changes every monitor
gs org.gnome.mutter dynamic-workspaces false
gs org.gnome.mutter workspaces-only-on-primary false
# Isolation: Alt+Tab only lists windows of the current workspace (dash isolation is the workspace-isolation extension below)
gs org.gnome.shell.app-switcher current-workspace-only true
gs org.gnome.mutter edge-tiling true
for i in 1 2 3 4; do
  gs org.gnome.desktop.wm.keybindings switch-to-workspace-$i "['<Super>$i']"
  gs org.gnome.desktop.wm.keybindings move-to-workspace-$i "['<Super><Shift>$i']"
  gs org.gnome.shell.keybindings switch-to-application-$i '[]'   # free Super+1..4 from dock apps
done
for i in 5 6 7 8 9; do gs org.gnome.shell.keybindings switch-to-application-$i '[]'; done
gs org.gnome.desktop.wm.keybindings switch-to-workspace-last "['<Super>0']"
gs org.gnome.desktop.wm.keybindings switch-to-workspace-left  "['<Control><Alt>Left','<Super>Page_Up']"
gs org.gnome.desktop.wm.keybindings switch-to-workspace-right "['<Control><Alt>Right','<Super>Page_Down']"
gs org.gnome.desktop.wm.keybindings move-to-workspace-left  "['<Control><Alt><Shift>Left','<Super><Shift>Page_Up']"
gs org.gnome.desktop.wm.keybindings move-to-workspace-right "['<Control><Alt><Shift>Right','<Super><Shift>Page_Down']"
gs org.gnome.desktop.wm.keybindings move-to-monitor-left  "['<Super><Shift>Left']"
gs org.gnome.desktop.wm.keybindings move-to-monitor-right "['<Super><Shift>Right']"
gs org.gnome.mutter.keybindings toggle-tiled-left  "['<Super>Left']"
gs org.gnome.mutter.keybindings toggle-tiled-right "['<Super>Right']"

# Overview: Super and Super+S (what the touchegg gestures send). Alt+Space is the rofi launcher (below). The window menu moves.
gs org.gnome.desktop.wm.keybindings activate-window-menu "['<Shift><Alt>space']"
gs org.gnome.shell.keybindings toggle-overview "['<Super>s']"
# Show desktop (Super+D): bin/toggle-desktop minimises every window on the current workspace
# only (press again to restore with focus). Native show-desktop is left unbound: it hides
# windows without minimising, so they cannot be restored one by one.
gs org.gnome.desktop.wm.keybindings show-desktop '[]'
# File manager key
gs org.gnome.settings-daemon.plugins.media-keys home "['<Super>e']"
# Keyboard layer (tty rework, see ../shortcut.md). Super+H/J/K/L focus keys live in the tty extension, so
# minimise moves off Super+H and lock off Super+L; quick settings leaves Super+S (that key is the overview).
gs org.gnome.desktop.wm.keybindings close "['<Super>q', '<Alt>F4']"
gs org.gnome.desktop.wm.keybindings toggle-maximized "['<Super>f', '<Alt>F10']"
gs org.gnome.desktop.wm.keybindings toggle-fullscreen "['<Super><Shift>f']"
gs org.gnome.desktop.wm.keybindings minimize "['<Super>minus']"
gs org.gnome.settings-daemon.plugins.media-keys screensaver "['<Control><Alt>l']"
gs org.gnome.shell.keybindings toggle-quick-settings "['<Super>c']"

# Touchpad / power
gs org.gnome.desktop.peripherals.touchpad tap-to-click true
gs org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout 6000
gs org.gnome.settings-daemon.plugins.power sleep-inactive-battery-timeout 1200

# Notifications / OSD / sound (banner style is shell-themed; keep banners on, lock-screen off)
gs org.gnome.desktop.notifications show-banners true
gs org.gnome.desktop.notifications show-in-lock-screen false
gs org.gnome.desktop.sound event-sounds true
gs org.gnome.desktop.sound input-feedback-sounds false

# Files (Nautilus, GTK4): location entry, thumbnails, counts — matches dark sidebar in gtk4.css
gs org.gnome.nautilus.preferences always-use-location-entry true || true
gs org.gnome.nautilus.preferences show-image-thumbnails 'always' || true
gs org.gnome.nautilus.preferences show-directory-item-counts 'always' || true
gs org.gnome.nautilus.list-view default-zoom-level 'small' || true

# Chrome / Chromium: force dark WebUI + GTK theme so it follows Mocha (needs relaunch)
mkdir -p ~/.config
if ! grep -qs "force-dark-mode" ~/.config/chrome-flags.conf 2>/dev/null; then
  cat >> ~/.config/chrome-flags.conf <<'FLAGS'
--force-dark-mode
--enable-features=WebUIDarkMode
--gtk-version=4
FLAGS
fi

# Qt apps: Adwaita-dark + qt5ct Mocha palette (needs: sudo apt install qt5ct adwaita-qt qt6ct)
mkdir -p ~/.config/environment.d
cat > ~/.config/environment.d/10-qt-mocha.conf <<'ENV'
QT_QPA_PLATFORMTHEME=qt5ct
QT_STYLE_OVERRIDE=adwaita-dark
ENV

# Custom shortcuts for ws-add / ws-close (clipsnip registers its own; append, don't overwrite)
base=/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings
schema=org.gnome.settings-daemon.plugins.media-keys.custom-keybinding
add_key() { # id name command binding
  local path="$base/$1/" cur
  gsettings set "$schema:$path" name "$2"
  gsettings set "$schema:$path" command "$3"
  gsettings set "$schema:$path" binding "$4"
  cur=$(gsettings get org.gnome.settings-daemon.plugins.media-keys custom-keybindings)
  case $cur in *"'$path'"*) ;; *)
    cur=${cur/@as /}; cur=${cur%]}; [ "$cur" = "[" ] || cur="$cur, "
    gsettings set org.gnome.settings-daemon.plugins.media-keys custom-keybindings "$cur'$path']";;
  esac
}
add_key ws-add   'New workspace'         "$HOME/.local/bin/ws-add"   '<Super><Control>n'
add_key ws-close 'Close last workspace'  "$HOME/.local/bin/ws-close" '<Super><Control>w'
# Win+D show-desktop toggle (real minimise per window, so the genie animation plays)
add_key toggle-desktop 'Show desktop (minimise)' "$HOME/.local/bin/toggle-desktop" '<Super>d'
add_key terminal 'Terminal' 'gnome-terminal' '<Super>Return'
add_key browser 'Web browser' "sh -c 'gtk-launch \"\$(xdg-settings get default-web-browser)\"'" '<Super>b'
# Rofi command palette (Catppuccin theme in catppuccin/rofi/): windows, apps, commands and shortcut.md
# on Super+Space and Alt+Space. Install: sudo apt install rofi
if command -v rofi >/dev/null; then
  add_key rofi-drun 'Command palette (rofi)' "$HOME/.local/bin/palette" '<Super>space'
  add_key rofi-drun-alt 'Command palette (rofi)' "$HOME/.local/bin/palette" '<Alt>space'
  gs org.gnome.desktop.wm.keybindings switch-input-source "['XF86Keyboard']"   # Super+Space belongs to rofi
  gs org.gnome.desktop.wm.keybindings switch-input-source-backward "['<Shift>XF86Keyboard']"
fi
# Header bar / tab styling for GTK3 apps (GNOME Terminal)
mkdir -p ~/.config/gtk-3.0
if [ -e ~/.config/gtk-3.0/gtk.css ] && ! grep -q "Catppuccin Mocha polish" ~/.config/gtk-3.0/gtk.css; then
  cp ~/.config/gtk-3.0/gtk.css ~/.config/gtk-3.0/gtk.css.bak
fi
install -m644 "$here/gtk3.css" ~/.config/gtk-3.0/gtk.css

# GNOME Shell extensions (need internet once; the shell must be restarted to load them: Alt+F2, r, Enter on X11)
#   3193 Blur my Shell: blurred overview and terminal background (top bar and popups stay solid)
#   3843 Just Perfection: compact top bar, fewer icons
#   4105 Notification Banner Position: move banners (top bar OSD position)
ext_dir=~/.local/share/gnome-shell/extensions
install_ext() { # pk uuid
  [ -d "$ext_dir/$2" ] && return 0
  local tmp ver url; tmp=$(mktemp -d); ver=$(gnome-shell --version | grep -o '[0-9]*' | head -1)
  url=$(curl -fsS "https://extensions.gnome.org/extension-info/?pk=$1&shell_version=$ver" | python3 -c 'import sys,json;print(json.load(sys.stdin)["download_url"])') &&
    curl -fsSL "https://extensions.gnome.org$url" -o "$tmp/e.zip" &&
    gnome-extensions install --force "$tmp/e.zip" || echo "skipped: could not install $2"
  rm -rf "$tmp"
}
enable_ext() {
  local cur; cur=$(gsettings get org.gnome.shell enabled-extensions)
  case $cur in *"$1"*) ;; *)
    cur=${cur/@as /}; cur=${cur%]}; [ "$cur" = "[" ] || cur="$cur, "
    gsettings set org.gnome.shell enabled-extensions "$cur'$1']";;
  esac
}
ext_set() { # uuid schema key value  (extension schemas are not on the default schema path)
  GSETTINGS_SCHEMA_DIR="$ext_dir/$1/schemas" gsettings set "$2" "$3" "$4" 2>/dev/null || echo "skipped: $2 $3"
}
if command -v gnome-extensions >/dev/null; then
  gs org.gnome.shell disable-user-extensions false
  blur=blur-my-shell@aunetx; jp=just-perfection-desktop@just-perfection; nbpos='notification-position@drugo.dev'
  lamp=compiz-alike-magic-lamp-effect@hermes83.github.com; dock=dash-to-dock@micxgx.gmail.com
  install_ext 3193 $blur; install_ext 3843 $jp; install_ext 4105 $nbpos
  install_ext 3740 $lamp; install_ext 307 $dock   # genie minimise animation + the dock (kept by choice)
  # Replaced by the tty statusline (2026-12-09). Disabled, not uninstalled: Vitals and Media Controls
  # (tty draws cpu/mem/net and the track as text) and material-you (tty theme).
  for e in Vitals@CoreCoding.com mediacontrols@cliffniff.github.com material-you@aiyu.local; do
    gnome-extensions disable "$e" 2>/dev/null || true
  done
  # Local extensions (in this repo), copied fresh each run:
  #   workspace-isolation: dash click opens a new window on the current workspace
  #   audio-output-switcher: top-bar volume + every output port (even ones PipeWire calls unavailable)
  #   display-brightness: top-bar sliders for the laptop panel and DDC/CI monitors (needs ddcutil + i2c group)
  #   open-on-primary: launched apps open on the primary monitor, not the one under the mouse (Windows 11 style)
  #   tty: terminal-style shell (Catppuccin Mocha, monospace), statusline top bar, sudo-style polkit prompt,
  #        Super+H/J/K/L focus keys and the Super+/ shortcut sheet (reads ../shortcut.md)
  #   thermal-status: CPU/GPU temperature, both fans and the power profile in the top bar (ASUS TUF hwmon)
  #   session-bridge: D-Bus helpers for ~/.local/bin scripts (show desktop, workspace switch, paste) on X11 and Wayland
  #   windows-snap-nav: Super+Arrows snap / maximise / minimise across monitors, Super+Shift+Left/Right move monitor
  iso=workspace-isolation@aiyu.local; audio=audio-output-switcher@aiyu.local; bright=display-brightness@aiyu.local
  primary=open-on-primary@aiyu.local; tty=tty@aiyu.local
  thermal=thermal-status@aiyu.local; bridge=session-bridge@aiyu.local; snap=windows-snap-nav@aiyu.local
  mkdir -p "$ext_dir"
  for e in $iso $audio $bright $primary $tty $thermal $bridge $snap; do
    rm -rf "${ext_dir:?}/${e:?}" && cp -r "$here/extensions/$e" "$ext_dir/"
    [ -d "$ext_dir/$e/schemas" ] && glib-compile-schemas "$ext_dir/$e/schemas"
  done
  install -m644 "$here/../shortcut.md" "$ext_dir/$tty/"
  # display-brightness replaces the upstream ddcutil extension; keep only one on the top bar
  old_bright=display-brightness-ddcutil@themightydeity.github.com
  gnome-extensions disable $old_bright 2>/dev/null || true
  for e in $blur $jp $nbpos $lamp $dock $iso $audio $bright $primary $thermal $bridge $snap $tty; do [ -d "$ext_dir/$e" ] && enable_ext $e; done

  if [ -d "$ext_dir/$jp" ]; then
    j() { ext_set $jp org.gnome.shell.extensions.just-perfection "$@"; }
    j panel-size 30                  # compact top bar (default 32)
    j panel-button-padding-size 6
    j panel-indicator-padding-size 4
    j clock-menu-position 1          # clock on the right (tty then pins it to the far right)
    j world-clock false; j weather false; j events-button false
    j accessibility-menu false; j keyboard-layout false
    j panel-notification-icon false  # no separate notification dot
  fi
  if [ -d "$ext_dir/$blur" ]; then
    b() { ext_set $blur org.gnome.shell.extensions.blur-my-shell"$1" "${@:2}"; }
    b .panel blur false            # solid statusline
    b .popup blur false            # solid menus and dialogs (blur made them translucent glass)
    b .overview blur true;         b .overview sigma 30
    b .applications blur true;     b .applications enable-all false
    b .applications whitelist "['Gnome-terminal']"
    b .applications sigma 25;      b .applications opacity 215
  fi
  if [ -d "$ext_dir/$nbpos" ]; then
    n() { ext_set $nbpos org.gnome.shell.extensions.notification-position "$@"; }
    n position 1
  fi
fi

# Libadwaita (GTK4) apps: Files, Settings... The WhiteSur symlinks from the Cinnamon makeover are kept as *.whitesur.bak
mkdir -p ~/.config/gtk-4.0
for f in gtk.css gtk-dark.css; do
  t=~/.config/gtk-4.0/$f
  if [ -L "$t" ]; then mv "$t" "$t.whitesur.bak"
  elif [ -e "$t" ] && ! grep -q "Catppuccin Mocha for libadwaita" "$t"; then cp "$t" "$t.bak"; fi
  install -m644 "$here/gtk4.css" "$t"
done

# Power: switch profile on plug/unplug + low-battery notifications (bin/power-watch, started at login)
install -m755 "$here/bin/power-watch" ~/.local/bin/
mkdir -p ~/.config/autostart
cat > ~/.config/autostart/power-watch.desktop <<DESK
[Desktop Entry]
Type=Application
Name=Power profile watcher
Exec=$HOME/.local/bin/power-watch
X-GNOME-Autostart-enabled=true
DESK
pgrep -f "$HOME/.local/bin/power-watch" >/dev/null || (setsid "$HOME/.local/bin/power-watch" >/dev/null 2>&1 &)

# Touchpad gestures (touchegg). Restart the user client so it reloads the config.
if command -v touchegg >/dev/null; then
  mkdir -p ~/.config/touchegg
  if ! cmp -s "$here/touchegg.conf" ~/.config/touchegg/touchegg.conf; then
    install -m644 "$here/touchegg.conf" ~/.config/touchegg/touchegg.conf
    pkill -x -u "$USER" touchegg 2>/dev/null || true   # the --daemon runs as root and is left alone
    (setsid touchegg >/dev/null 2>&1 &)
  fi
fi
# Chrome media bridge: one media card per playing tab (the extension itself is loaded by hand, see its README)
"$here/chrome-media-bridge/install.sh" >/dev/null

echo "GNOME settings applied."
