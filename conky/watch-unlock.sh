#!/bin/bash
# Restart Conky Mond on screen unlock or monitor layout change so it always stays on the primary display
trap 'kill $(jobs -p) 2>/dev/null' EXIT

restart_conky() {
    sleep 2
    systemctl --user restart conky-mond.service
}

# Watch screen unlock
/usr/bin/gdbus monitor --session --dest org.gnome.ScreenSaver --object-path /org/gnome/ScreenSaver | while IFS= read -r line; do
    if [[ "$line" == *"ActiveChanged (false,)"* ]]; then
        restart_conky
    fi
done &

# Watch monitor hotplug / primary display changes
/usr/bin/gdbus monitor --session --dest org.gnome.Mutter.DisplayConfig --object-path /org/gnome/Mutter/DisplayConfig | while IFS= read -r line; do
    if [[ "$line" == *"MonitorsChanged"* ]]; then
        restart_conky
    fi
done &

wait
