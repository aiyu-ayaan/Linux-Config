// Top bar as a statusline: [1:code] 2:chrome 3 › focused title ... ♪ track  cpu mem ↓↑ ... wed 09 dec 12:38
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {getMixerControl} from 'resource:///org/gnome/shell/ui/status/volume.js';
import {formatRate, shortAppName} from './util.js';

const MPRIS = 'org.mpris.MediaPlayer2.';
const decoder = new TextDecoder();

function windowLabel(win) {
    const app = Shell.WindowTracker.get_default().get_window_app(win);
    return shortAppName(app?.get_name() ?? win.get_wm_class());
}

// Windows that belong to one workspace (sticky windows on other monitors belong to all of them)
function workspaceWindows(ws) {
    return global.display.get_tab_list(Meta.TabList.NORMAL, ws)
        .filter(w => !w.is_on_all_workspaces() && !w.skip_taskbar);
}

const readProc = path => decoder.decode(GLib.file_get_contents(path)[1]);

class Workspaces {
    constructor() {
        this.actor = new St.BoxLayout({style_class: 'tty-workspaces', reactive: true});
        this.actor.connect('scroll-event', (_a, event) => {
            const dir = event.get_scroll_direction();
            const ws = global.workspace_manager.get_active_workspace();
            const next = dir === Clutter.ScrollDirection.UP ? Meta.MotionDirection.LEFT
                : dir === Clutter.ScrollDirection.DOWN ? Meta.MotionDirection.RIGHT : null;
            if (next !== null)
                ws.get_neighbor(next).activate(global.get_current_time());
            return Clutter.EVENT_STOP;
        });
        this._wm = global.workspace_manager;
        this._wsSignals = [];
        this._ids = [
            this._wm.connect('notify::n-workspaces', () => this._rebind()),
            this._wm.connect('active-workspace-changed', () => this._queue()),
        ];
        this._focusId = global.display.connect('notify::focus-window', () => this._queue());
        this._rebind();
    }

    _rebind() {
        // a removed workspace is already gone, and its signals with it: only disconnect live ones
        const live = new Set(Array.from({length: this._wm.n_workspaces}, (_, i) => this._wm.get_workspace_by_index(i)));
        this._wsSignals.filter(([ws]) => live.has(ws)).forEach(([ws, id]) => ws.disconnect(id));
        this._wsSignals = [];
        for (let i = 0; i < this._wm.n_workspaces; i++) {
            const ws = this._wm.get_workspace_by_index(i);
            for (const sig of ['window-added', 'window-removed'])
                this._wsSignals.push([ws, ws.connect(sig, () => this._queue())]);
        }
        this._queue();
    }

    _queue() {
        this._idle ||= GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._idle = 0;
            this._sync();
            return GLib.SOURCE_REMOVE;
        });
    }

    _sync() {
        this.actor.destroy_all_children();
        const active = this._wm.get_active_workspace_index();
        for (let i = 0; i < this._wm.n_workspaces; i++) {
            const ws = this._wm.get_workspace_by_index(i);
            const wins = workspaceWindows(ws);
            const btn = new St.Button({
                style_class: 'tty-ws',
                label: wins.length ? `${i + 1}:${windowLabel(wins[0])}` : `${i + 1}`,
                y_align: Clutter.ActorAlign.CENTER,
            });
            if (i === active)
                btn.add_style_class_name('tty-ws-active');
            else if (!wins.length)
                btn.add_style_class_name('tty-ws-empty');
            if (wins.some(w => w.demands_attention || w.urgent))
                btn.add_style_class_name('tty-ws-urgent');
            btn.connect('clicked', () => ws.activate(global.get_current_time()));
            this.actor.add_child(btn);
        }
    }

    destroy() {
        if (this._idle)
            GLib.source_remove(this._idle);
        this._wsSignals.forEach(([ws, id]) => ws.disconnect(id));
        this._ids.forEach(id => this._wm.disconnect(id));
        global.display.disconnect(this._focusId);
        this.actor.destroy();
    }
}

// "› title" of the focused window
class Title {
    constructor() {
        this.actor = new St.Label({style_class: 'tty-title', y_align: Clutter.ActorAlign.CENTER});
        this._focusId = global.display.connect('notify::focus-window', () => this._track());
        this._track();
    }

    _track() {
        if (this._win)
            this._win.disconnect(this._titleId);
        this._win = global.display.focus_window;
        this._titleId = this._win?.connect('notify::title', () => this._sync());
        this._sync();
    }

    _sync() {
        const w = this._win;
        this.actor.text = w ? `› ${w.title ?? windowLabel(w)}` : '';
    }

    destroy() {
        if (this._win)
            this._win.disconnect(this._titleId);
        global.display.disconnect(this._focusId);
        this.actor.destroy();
    }
}

// Media: one card per playing source, like a phone's media notification. MPRIS players (Chrome, VLC, Spotify...)
// get title, source, artwork and a real play/pause. Chrome reports only one tab over MPRIS, so each extra Chrome
// sound stream gets a card without a title and a mute button (the desktop cannot pause a tab Chrome does not report).
// The bar shows the first card's track and "+N" for the rest.
const BRIDGE = `${MPRIS}chromebridge.`; // gnome/chrome-media-bridge: one player per Chrome tab
const artIcon = (url, entry) => url?.startsWith('file://') ? new Gio.FileIcon({file: Gio.File.new_for_uri(url)})
    : (entry && Gio.DesktopAppInfo.new(`${entry}.desktop`)?.get_icon()) ?? null;

const Card = GObject.registerClass(
class Card extends PopupMenu.PopupBaseMenuItem {
    _init({gicon, title, source, button, onButton}) {
        super._init({reactive: false, can_focus: false, style_class: 'tty-card'});
        this.add_child(new St.Icon({gicon: gicon ?? new Gio.ThemedIcon({name: 'audio-x-generic-symbolic'}),
            icon_size: 40, style_class: 'tty-card-art', y_align: Clutter.ActorAlign.CENTER}));
        const text = new St.BoxLayout({vertical: true, x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        for (const [str, cls] of [[title, 'tty-card-title'], [source, 'tty-card-source']]) {
            const l = new St.Label({text: str, style_class: cls});
            l.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            text.add_child(l);
        }
        this.add_child(text);
        const btn = new St.Button({label: button, style_class: 'tty-card-button', can_focus: true,
            y_align: Clutter.ActorAlign.CENTER});
        btn.connect('clicked', onButton);
        this.add_child(btn);
    }
});

const MediaButton = GObject.registerClass(
class MediaButton extends PanelMenu.Button {
    _init() {
        super._init(0.5, 'tty media', false);
        this.add_style_class_name('tty-media');
        this._label = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this.add_child(this._label);
        this._label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.menu.actor.add_style_class_name('tty-media-menu');
        this.visible = false;

        this._mixer = getMixerControl();
        this._mixerIds = ['stream-added', 'stream-removed', 'stream-changed'].map(sig => this._mixer.connect(sig, () => this._queue()));
        const bus = Gio.DBus.session;
        this._subs = [
            bus.signal_subscribe('org.freedesktop.DBus', 'org.freedesktop.DBus', 'NameOwnerChanged',
                '/org/freedesktop/DBus', null, Gio.DBusSignalFlags.NONE, (...args) => {
                    if (args.at(-1).deepUnpack()[0].startsWith(MPRIS))
                        this._queue();
                }),
            bus.signal_subscribe(null, 'org.freedesktop.DBus.Properties', 'PropertiesChanged',
                '/org/mpris/MediaPlayer2', null, Gio.DBusSignalFlags.NONE, () => this._queue()),
        ];
        this._queue();
    }

    _queue() {
        if (this._timer)
            return;
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 250, () => {
            this._timer = 0;
            this._refresh().catch(e => logError(e, 'tty: mpris'));
            return GLib.SOURCE_REMOVE;
        });
    }

    async _getAll(bus, name, iface) {
        const r = await bus.call(name, '/org/mpris/MediaPlayer2', 'org.freedesktop.DBus.Properties', 'GetAll',
            new GLib.Variant('(s)', [iface]), new GLib.VariantType('(a{sv})'), Gio.DBusCallFlags.NONE, 1000, null);
        return r.recursiveUnpack()[0];
    }

    async _refresh() {
        const bus = Gio.DBus.session;
        const reply = await bus.call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus',
            'ListNames', null, new GLib.VariantType('(as)'), Gio.DBusCallFlags.NONE, -1, null);
        const players = [];
        for (const name of reply.deepUnpack()[0].filter(n => n.startsWith(MPRIS))) {
            try {
                const p = await this._getAll(bus, name, 'org.mpris.MediaPlayer2.Player');
                const root = await this._getAll(bus, name, 'org.mpris.MediaPlayer2');
                const meta = p.Metadata ?? {};
                if (!['Playing', 'Paused'].includes(p.PlaybackStatus) || !meta['xesam:title'])
                    continue;
                players.push({name, playing: p.PlaybackStatus === 'Playing', meta, entry: root.DesktopEntry,
                    title: String(meta['xesam:title']).trim(), identity: root.Identity ?? name.slice(MPRIS.length)});
            } catch {
                // a player that went away between ListNames and GetAll
            }
        }
        if (this._destroyed)
            return;
        // with the bridge running, Chrome's own player only duplicates one of its tabs
        if (players.some(p => p.name.startsWith(BRIDGE)))
            players.splice(0, players.length, ...players.filter(p => !p.name.includes('.chromium.')));
        players.sort((x, y) => y.playing - x.playing);
        this._cards = players.map(p => {
            const artist = [].concat(p.meta['xesam:artist'] ?? []).join(', ');
            return {
                gicon: artIcon(p.meta['mpris:artUrl'], p.entry), title: p.title,
                source: [p.identity.toLowerCase(), artist].filter(Boolean).join(' · '),
                bar: `${p.playing ? '▶' : '‖'} ${p.title}${artist ? ` — ${artist}` : ''}`,
                button: p.playing ? '‖' : '▶', onButton: () => this._call(p.name, 'PlayPause'),
            };
        });
        // shortcut: streams are matched to players by app name only; two players of one app with an extra
        // untitled stream could pair wrongly. Upgrade by matching D-Bus PIDs to application.process.id.
        const left = new Map();
        for (const p of players) {
            const k = p.identity.toLowerCase();
            left.set(k, (left.get(k) ?? 0) + 1);
        }
        for (const st of this._mixer.get_sink_inputs()) {
            const app = st.get_name();
            if (!app) // Gvc leaves sink-input state INVALID, so a paused tab's open stream still counts
                continue;
            const k = [...left.keys()].find(id => app.toLowerCase().includes(id) && left.get(id) > 0);
            if (k) {
                left.set(k, left.get(k) - 1);
                continue;
            }
            const muted = st.get_is_muted();
            this._cards.push({
                gicon: st.get_gicon(), title: muted ? 'muted' : 'sound (no title from app)',
                source: `${shortAppName(app)} · other tab or player`,
                bar: `♪ ${shortAppName(app)}`, button: muted ? '🔇' : '🔊',
                onButton: () => {
                    st.change_is_muted(!st.get_is_muted());
                    this._queue();
                },
            });
        }
        this.visible = this._cards.length > 0;
        if (!this.visible) {
            this.menu.close();
            return;
        }
        const more = this._cards.length > 1 ? `  +${this._cards.length - 1}` : '';
        this._label.text = this._cards[0].bar + more;
        this.menu.removeAll(); // PopupMenu will not open while empty, so keep it filled
        this._cards.forEach(c => this.menu.addMenuItem(new Card(c)));
    }

    _call(name, method) {
        Gio.DBus.session.call(name, '/org/mpris/MediaPlayer2', 'org.mpris.MediaPlayer2.Player', method,
            null, null, Gio.DBusCallFlags.NONE, -1, null, null);
        this._queue();
    }

    destroy() {
        this._destroyed = true;
        if (this._timer)
            GLib.source_remove(this._timer);
        this._mixerIds.forEach(id => this._mixer.disconnect(id));
        this._subs.forEach(id => Gio.DBus.session.signal_unsubscribe(id));
        super.destroy();
    }
});

class Media {
    constructor() {
        this.button = new MediaButton();
        this.actor = this.button.container; // PanelMenu.Button lives in a bin; the panel box takes the bin
        Main.panel.menuManager.addMenu(this.button.menu);
    }

    destroy() {
        this.button.destroy();
    }
}

// cpu 12%  mem 6.1G  ↓2K ↑0K from /proc every 2 s. Click opens the configured monitor (btop).
class Stats {
    constructor(settings) {
        this._settings = settings;
        this.actor = new St.Button({style_class: 'tty-stats', y_align: Clutter.ActorAlign.CENTER});
        const box = new St.BoxLayout();
        this._cpu = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this._mem = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this._net = new St.Label({y_align: Clutter.ActorAlign.CENTER, style_class: 'tty-net'});
        for (const l of [this._cpu, this._mem, this._net]) {
            l.clutter_text.ellipsize = Pango.EllipsizeMode.NONE; // widths change every sample
            box.add_child(l);
        }
        this.actor.set_child(box);
        this.actor.connect('clicked', () => {
            try {
                GLib.spawn_command_line_async(this._settings.get_string('monitor-command'));
            } catch (e) {
                logError(e, 'tty: monitor-command');
            }
        });
        this._last = null;
        this._sample();
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, 2, () => {
            this._sample();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _sample() {
        try {
            const now = GLib.get_monotonic_time() / 1e6;
            const cpu = readProc('/proc/stat').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
            const busy = cpu.reduce((a, b) => a + b, 0) - cpu[3] - cpu[4];
            const total = cpu.reduce((a, b) => a + b, 0);
            const mem = Object.fromEntries(readProc('/proc/meminfo').split('\n')
                .map(l => l.match(/^(\w+):\s+(\d+)/)).filter(Boolean).map(m => [m[1], Number(m[2])]));
            let rx = 0, tx = 0;
            for (const line of readProc('/proc/net/dev').split('\n').slice(2)) {
                const [iface, rest] = line.split(':');
                if (!rest || iface.trim() === 'lo')
                    continue;
                const f = rest.trim().split(/\s+/).map(Number);
                rx += f[0];
                tx += f[8];
            }
            const last = this._last;
            this._last = {now, busy, total, rx, tx};
            const usedGiB = (mem.MemTotal - mem.MemAvailable) / 1024 / 1024;
            this._mem.text = `mem ${usedGiB.toFixed(1).padStart(4)}G`;
            this._setLevel(this._mem, 1 - mem.MemAvailable / mem.MemTotal);
            if (!last)
                return;
            const pct = (busy - last.busy) / Math.max(1, total - last.total);
            this._cpu.text = `cpu ${String(Math.round(pct * 100)).padStart(3)}%`;
            this._setLevel(this._cpu, pct);
            const dt = Math.max(0.1, now - last.now);
            this._net.text = `↓${formatRate((rx - last.rx) / dt).padStart(10)} ↑${formatRate((tx - last.tx) / dt).padStart(10)}`;
        } catch (e) {
            logError(e, 'tty: stats');
        }
    }

    _setLevel(label, frac) {
        label.style_class = frac > 0.9 ? 'tty-crit' : frac > 0.7 ? 'tty-warn' : '';
    }

    destroy() {
        GLib.source_remove(this._timer);
        this.actor.destroy();
    }
}

export class Statusline {
    constructor(settings) {
        const panel = Main.panel;
        this._activities = panel.statusArea.activities;
        this._activities?.container.hide();

        this._left = new St.BoxLayout({style_class: 'tty-left'});
        this._workspaces = new Workspaces();
        this._title = new Title();
        this._left.add_child(this._workspaces.actor);
        this._left.add_child(this._title.actor);
        panel._leftBox.insert_child_at_index(this._left, 0);

        this._right = new St.BoxLayout({style_class: 'tty-right'});
        this._media = new Media();
        this._stats = new Stats(settings);
        this._right.add_child(this._media.actor);
        this._right.add_child(this._stats.actor);
        panel._rightBox.insert_child_at_index(this._right, 0);
        // extensions enabled after tty insert their icons at index 0 too; keep media + stats first
        this._rightId = panel._rightBox.connect('child-added', box => {
            if (box.get_child_at_index(0) !== this._right)
                box.set_child_at_index(this._right, 0);
        });

        // Clock as "wed 09 dec  12:38" (24 h) at the far right, tmux style; the date menu itself stays
        const dm = panel.statusArea.dateMenu;
        this._dateMenu = dm;
        this._clockHome = [dm.container.get_parent(), dm.container.get_parent().get_children().indexOf(dm.container)];
        dm.container.get_parent().remove_child(dm.container);
        panel._rightBox.add_child(dm.container);
        this._clock = new St.Label({style_class: 'clock tty-clock', y_align: Clutter.ActorAlign.CENTER});
        dm._clockDisplay.get_parent().insert_child_above(this._clock, dm._clockDisplay);
        dm._clockDisplay.hide();
        this._clockId = dm._clock.connect('notify::clock', () => this._tick());
        this._tick();
    }

    _tick() {
        this._clock.text = GLib.DateTime.new_now_local().format('%a %d %b  %H:%M').toLowerCase();
    }

    destroy() {
        this._dateMenu._clock.disconnect(this._clockId);
        Main.panel._rightBox.disconnect(this._rightId);
        this._dateMenu._clockDisplay.show();
        const [home, index] = this._clockHome;
        this._dateMenu.container.get_parent()?.remove_child(this._dateMenu.container);
        home.insert_child_at_index(this._dateMenu.container, index);
        this._clock.destroy();
        [this._workspaces, this._title, this._media, this._stats].forEach(p => p.destroy());
        this._left.destroy();
        this._right.destroy();
        this._activities?.container.show();
    }
}
