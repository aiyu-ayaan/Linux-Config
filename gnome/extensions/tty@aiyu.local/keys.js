// Keyboard layer: focus windows by direction or in order, and the Super+/ shortcut sheet.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';
import {parseShortcuts, pickDirectional} from './util.js';

function candidates() {
    const ws = global.workspace_manager.get_active_workspace();
    return global.display.get_tab_list(Meta.TabList.NORMAL, ws).filter(w => !w.minimized);
}

const center = r => ({x: r.x + r.width / 2, y: r.y + r.height / 2});

function focusDirection(dx) {
    const cur = global.display.focus_window;
    const wins = candidates().filter(w => w !== cur);
    if (!cur)
        return wins[0]?.activate(global.get_current_time());
    const pts = wins.map(w => ({w, ...center(w.get_frame_rect())}));
    const best = pickDirectional(center(cur.get_frame_rect()), pts, dx);
    best?.w.activate(global.get_current_time());
}

// Cycle in a stable order (creation order), so repeated presses walk every window once
function focusCycle(step) {
    const wins = candidates().sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
    if (!wins.length)
        return;
    const i = wins.indexOf(global.display.focus_window);
    wins[(i + step + wins.length) % wins.length].activate(global.get_current_time());
}

export function showCheatsheet(path) {
    let md;
    try {
        md = new TextDecoder().decode(GLib.file_get_contents(path)[1]);
    } catch {
        Main.notify('tty', `shortcut sheet not found: ${path} (run gnome/apply.sh)`);
        return;
    }
    const dialog = new ModalDialog.ModalDialog({styleClass: 'tty-cheatsheet', destroyOnClose: true});
    dialog.contentLayout.add_child(new St.Label({style_class: 'tty-cheatsheet-title', text: '$ man shortcuts'}));

    // Sections flow into three columns, balanced by row count
    const sections = parseShortcuts(md);
    const cols = [0, 1, 2].map(() => ({box: new St.BoxLayout({vertical: true, style_class: 'tty-cheatsheet-col'}), n: 0}));
    for (const s of sections) {
        const col = cols.reduce((a, b) => b.n < a.n ? b : a);
        col.n += s.rows.length + 2;
        col.box.add_child(new St.Label({style_class: 'tty-cheatsheet-section', text: `# ${s.title.toLowerCase()}`}));
        for (const [keys, action] of s.rows) {
            const row = new St.BoxLayout({style_class: 'tty-cheatsheet-row'});
            for (const [cls, text] of [['tty-cheatsheet-keys', keys], ['tty-cheatsheet-action', action]]) {
                const label = new St.Label({style_class: cls, text, x_expand: cls.endsWith('action')});
                label.clutter_text.line_wrap = true;
                label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
                row.add_child(label);
            }
            col.box.add_child(row);
        }
    }
    const grid = new St.BoxLayout({style_class: 'tty-cheatsheet-grid'});
    cols.forEach(c => grid.add_child(c.box));
    const scroll = new St.ScrollView({style_class: 'tty-cheatsheet-scroll', hscrollbar_policy: St.PolicyType.NEVER});
    scroll.set_child(grid);
    dialog.contentLayout.add_child(scroll);
    dialog.addButton({label: '[esc] close', action: () => dialog.close(), key: Clutter.KEY_Escape});
    dialog.open();
}

export class Keys {
    constructor(settings, extensionPath) {
        this._names = [];
        const add = (name, handler) => {
            Main.wm.addKeybinding(name, settings, Meta.KeyBindingFlags.NONE,
                Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, handler);
            this._names.push(name);
        };
        add('show-cheatsheet', () => showCheatsheet(GLib.build_filenamev([extensionPath, 'shortcut.md'])));
        add('focus-left', () => focusDirection(-1));
        add('focus-right', () => focusDirection(1));
        add('focus-next', () => focusCycle(1));
        add('focus-prev', () => focusCycle(-1));
    }

    destroy() {
        this._names.forEach(n => Main.wm.removeKeybinding(n));
    }
}
