"""GNOME Shell (mutter + gnome-settings-daemon)."""
from .common import *

NAME, STATUS = "gnome", "tested"
B = "org.gnome.settings-daemon.plugins.media-keys"
BASE = "/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings/"
S = "org.gnome.shell.keybindings"
# Area snip uses GNOME's own screenshot UI: it freezes the screen the moment the key is pressed and its key also
# works while a shell menu is open (calendar, notifications, quick settings), like the Windows Snipping Tool.
# A custom command cannot: gsd keybindings do not fire while the shell holds a menu, and the menu closes first.
FROZEN = "snip_area_clip"


def matches(de):
    return "gnome" in de and schema_exists(B)


def _others():
    return [p for p in gs_list(B, "custom-keybindings") if not is_ours(p.rstrip("/").rsplit("/", 1)[-1])]


def _free(key, accel):
    """Drop one accelerator from a shell keybinding, keeping any others on it (e.g. Super+M)."""
    if schema_exists(S):
        left = [a for a in gs_list(S, key) if norm(a) != norm(accel)]
        gs("set", S, key, str(left))


def apply(sc):
    """Custom commands (snip.sh) for everything except the area snip, which goes to GNOME's screenshot UI (see
    FROZEN). That UI copies to the clipboard and also saves a file in ~/Pictures/Screenshots, as Windows 11 does."""
    remove(sc)
    ids = []
    for cid, name, cmd, accels in actions(sc):
        if cid == f"clipsnip-{SNIPS[FROZEN][0]}":
            continue
        for n, accel in enumerate(accels):
            uid = cid if n == 0 else f"{cid}-{n + 1}"
            P = f"{B}.custom-keybinding:{BASE}{uid}/"
            gs("set", P, "name", name)
            gs("set", P, "command", cmd)
            gs("set", P, "binding", accel)
            ids.append(f"{BASE}{uid}/")
    gs("set", B, "custom-keybindings", str(_others() + ids))
    if schema_exists(S):
        for a in sc["clipboard_popup"]:
            _free("toggle-message-tray", a)  # GNOME binds Super+V to the notification list
        for key in ("show-screenshot-ui", "screenshot", "screenshot-window"):
            for accel in [a for k in SNIPS for a in sc[k]]:
                _free(key, accel)             # hand Print / Shift+Print etc. to snip.sh
        gs("set", S, "show-screenshot-ui", str(sc[FROZEN]))


def remove(sc):
    for old in gs_list(B, "custom-keybindings"):
        if is_ours(old.rstrip("/").rsplit("/", 1)[-1]):
            gs("reset-recursively", f"{B}.custom-keybinding:{old}")
    gs("set", B, "custom-keybindings", str(_others()))
    if schema_exists(S):
        for key in ("show-screenshot-ui", "screenshot", "screenshot-window"):
            gs("reset", S, key)               # back to GNOME defaults
