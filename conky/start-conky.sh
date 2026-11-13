#!/bin/bash
# Wait briefly for display/desktop to settle
sleep 1

# Fallback environment if not set
export DISPLAY="${DISPLAY:-:1}"
export LANG="${LANG:-en_IN.UTF-8}"
export LC_ALL="${LC_ALL:-en_IN.UTF-8}"

# Dynamically detect the primary monitor index from xrandr
PRIMARY_HEAD=$(/usr/bin/xrandr --listmonitors 2>/dev/null | awk '/\*\+/ || /\+\*/ {sub(":", "", $1); print $1; exit}')
PRIMARY_HEAD="${PRIMARY_HEAD:-0}"

exec /usr/bin/conky -c /home/aiyu/.config/conky/mond.conf -m "$PRIMARY_HEAD"
