import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// Wayland replacement for the xdotool/xprop calls in toggle-desktop, ws-add and
// clipsnip. Call with: gdbus call --session --dest org.aiyu.SessionBridge \
//   --object-path /org/aiyu/SessionBridge --method org.aiyu.SessionBridge.<Method>
const IFACE = `
<node>
  <interface name="org.aiyu.SessionBridge">
    <method name="ToggleDesktop"/>
    <method name="ActivateWorkspace"><arg type="i" direction="in" name="index"/></method>
    <method name="ActiveWindow">
      <arg type="s" direction="out" name="wmclass"/><arg type="s" direction="out" name="title"/>
    </method>
    <method name="ActivatePid"><arg type="u" direction="in" name="pid"/></method>
    <method name="Paste"><arg type="b" direction="in" name="shift"/></method>
  </interface>
</node>`;

// Gestures touchegg used to provide on X11. GNOME itself handles 3-finger
// left/right/up, libinput handles taps, browsers handle 2-finger pinch.
const SWIPE_THRESHOLD = 60;   // unaccelerated touchpad units
const PINCH_IN = 0.8, PINCH_OUT = 1.2;

const now = () => global.get_current_time();
const alive = w => w.get_compositor_private() !== null;

export default class SessionBridge extends Extension {
    enable() {
        this._hidden = new Map(); // workspace index -> [Meta.Window] we minimised
        this._keyboard = Clutter.get_default_backend().get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
        this._dbus = Gio.DBusExportedObject.wrapJSObject(IFACE, this);
        this._dbus.export(Gio.DBus.session, '/org/aiyu/SessionBridge');
        this._nameId = Gio.bus_own_name_on_connection(Gio.DBus.session,
            'org.aiyu.SessionBridge', Gio.BusNameOwnerFlags.NONE, null, null);
        this._gesture = null;
        global.stage.connectObject('captured-event::touchpad', this._onTouchpad.bind(this), this);

        // With the NVIDIA GPU as mutter's primary, the desktop wallpaper built during
        // login paints black (the overview's copy is fine). Rebuilding it once the
        // shell has finished starting up fixes it.
        const rebuild = () => {
            this._bgTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 2000, () => {
                this._bgTimeoutId = 0;
                Main.layoutManager._updateBackgrounds();
                return GLib.SOURCE_REMOVE;
            });
        };
        if (Main.layoutManager._startingUp) {
            this._startupId = Main.layoutManager.connect('startup-complete', () => {
                Main.layoutManager.disconnect(this._startupId);
                this._startupId = 0;
                rebuild();
            });
        } else {
            rebuild();
        }
    }

    disable() {
        if (this._startupId)
            Main.layoutManager.disconnect(this._startupId);
        if (this._bgTimeoutId)
            GLib.source_remove(this._bgTimeoutId);
        this._startupId = this._bgTimeoutId = 0;
        global.stage.disconnectObject(this);
        Gio.bus_unown_name(this._nameId);
        this._dbus.unexport();
        this._dbus = null;
        this._keyboard = null;
        this._hidden = null;
    }

    // Same behaviour as the X11 toggle-desktop: minimise the normal windows of the
    // current workspace (genie plays), second press restores and refocuses them.
    ToggleDesktop() {
        const ws = global.workspace_manager.get_active_workspace();
        const idx = ws.index();
        const visible = ws.list_windows().filter(w =>
            w.get_window_type() === Meta.WindowType.NORMAL && !w.minimized);
        const saved = (this._hidden.get(idx) ?? []).filter(alive);
        if (visible.length) {
            this._hidden.set(idx, [...new Set([...saved, ...visible])]);
            visible.forEach(w => w.minimize());
        } else if (saved.length) {
            this._hidden.delete(idx);
            saved.forEach(w => w.activate(now()));
        }
    }

    ActivateWorkspace(index) {
        global.workspace_manager.get_workspace_by_index(index)?.activate(now());
    }

    ActiveWindow() {
        const w = global.display.focus_window;
        return [w?.get_wm_class() ?? '', w?.get_title() ?? ''];
    }

    ActivatePid(pid) {
        global.display.list_all_windows()
            .find(w => w.get_pid() === pid)?.activate(now());
    }

    Paste(shift) {
        this._sendKeys([Clutter.KEY_Control_L, ...(shift ? [Clutter.KEY_Shift_L] : []), Clutter.KEY_v]);
    }

    _sendKeys(keys) {
        const t = GLib.get_monotonic_time();
        keys.forEach(k => this._keyboard.notify_keyval(t, k, Clutter.KeyState.PRESSED));
        [...keys].reverse().forEach(k => this._keyboard.notify_keyval(t, k, Clutter.KeyState.RELEASED));
    }

    _onTouchpad(actor, event) {
        const type = event.type();
        if (type !== Clutter.EventType.TOUCHPAD_SWIPE && type !== Clutter.EventType.TOUCHPAD_PINCH)
            return Clutter.EVENT_PROPAGATE;
        const fingers = event.get_touchpad_gesture_finger_count();
        const phase = event.get_gesture_phase();

        if (phase === Clutter.TouchpadGesturePhase.BEGIN) {
            this._gesture = {type, fingers, dx: 0, dy: 0, scale: 1};
            return Clutter.EVENT_PROPAGATE;
        }
        const g = this._gesture;
        if (!g || g.type !== type || g.fingers !== fingers)
            return Clutter.EVENT_PROPAGATE;

        if (phase === Clutter.TouchpadGesturePhase.UPDATE) {
            if (type === Clutter.EventType.TOUCHPAD_SWIPE) {
                const [dx, dy] = event.get_gesture_motion_delta_unaccelerated();
                g.dx += dx;
                g.dy += dy;
            } else {
                g.scale = event.get_gesture_pinch_scale();
            }
        } else {
            this._gesture = null;
            if (phase === Clutter.TouchpadGesturePhase.END)
                this._runGesture(g);
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _runGesture(g) {
        const normal = Main.actionMode === Shell.ActionMode.NORMAL;
        const overviewOk = normal || Main.actionMode === Shell.ActionMode.OVERVIEW;

        if (g.type === Clutter.EventType.TOUCHPAD_PINCH) {
            if (g.fingers !== 4 || !overviewOk)
                return;
            if (g.scale < PINCH_IN)
                Main.overview.toggle();
            else if (g.scale > PINCH_OUT)
                Main.overview.showApps();
            return;
        }

        if (!normal || Math.max(Math.abs(g.dx), Math.abs(g.dy)) < SWIPE_THRESHOLD)
            return;
        const dir = Math.abs(g.dx) > Math.abs(g.dy)
            ? (g.dx > 0 ? 'right' : 'left')
            : (g.dy > 0 ? 'down' : 'up');

        if (g.fingers === 3) {
            if (dir === 'down')
                this.ToggleDesktop();
            return;
        }
        if (g.fingers !== 4)
            return;

        const w = global.display.focus_window;
        if (dir === 'left' || dir === 'right') {
            // Same as Super+Left/Right, i.e. the windows-snap-nav snapping
            this._sendKeys([Clutter.KEY_Super_L, dir === 'left' ? Clutter.KEY_Left : Clutter.KEY_Right]);
        } else if (!w || w.get_window_type() !== Meta.WindowType.NORMAL) {
            return;
        } else if (dir === 'up') {
            if (w.get_maximized() === Meta.MaximizeFlags.BOTH)
                w.unmaximize(Meta.MaximizeFlags.BOTH);
            else if (w.can_maximize())
                w.maximize(Meta.MaximizeFlags.BOTH);
        } else if (w.can_minimize()) {
            w.minimize();
        }
    }
}
