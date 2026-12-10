# Conky Mond Wallpaper Widget

Minimalist desktop clock and live weather widget inspired by the Rainmeter **Mond** skin, built for GNOME X11.

## Features

- **Typography**: Spaced uppercase weekday in **Electroharmonix**, date (`DD MONTH YYYY`), 12-hour time (`-HH:MM-`), and live local weather (`TEMP | CONDITION` via `wttr.in`) in **Montserrat**.
- **Styling**: Fully transparent ARGB window pinned below all windows with a soft black drop shadow (`draw_shades = true`).
- **Primary Display Tracking**: Dynamically detects the primary (`+*`) display via `xrandr --listmonitors` and centers vertically on the left side (`middle_left`).
- **Auto-Recovery**: Systemd user watcher (`conky-mond-watch.service`) listens for `org.gnome.ScreenSaver` unlock and `org.gnome.Mutter.DisplayConfig` `MonitorsChanged` D-Bus signals to snap the widget back to the primary display after lock/unlock or external monitor hotplug.

## Install

```bash
./conky/apply.sh
```

## Files

- `mond.conf` — Conky configuration and layout.
- `start-conky.sh` — Detects primary monitor index and launches Conky.
- `watch-unlock.sh` — Watches screen unlock and monitor layout changes via `gdbus`.
- `conky-mond.service` — User systemd unit for the widget.
- `conky-mond-watch.service` — User systemd unit for the D-Bus watcher.
- `conky-mond.desktop` — XDG autostart entry.
