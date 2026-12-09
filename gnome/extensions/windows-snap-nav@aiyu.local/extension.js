import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import Gio from 'gi://Gio';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const MUTTER_SCHEMA = 'org.gnome.mutter.keybindings';
const WM_SCHEMA = 'org.gnome.desktop.wm.keybindings';

export default class WindowsSnapNav extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._mutterSettings = new Gio.Settings({ schema_id: MUTTER_SCHEMA });
        this._wmSettings = new Gio.Settings({ schema_id: WM_SCHEMA });

        // Save original keybindings to restore on disable
        this._savedBindings = {
            mutterLeft: this._mutterSettings.get_strv('toggle-tiled-left'),
            mutterRight: this._mutterSettings.get_strv('toggle-tiled-right'),
            wmUp: this._wmSettings.get_strv('maximize'),
            wmDown: this._wmSettings.get_strv('unmaximize'),
            wmMonLeft: this._wmSettings.get_strv('move-to-monitor-left'),
            wmMonRight: this._wmSettings.get_strv('move-to-monitor-right'),
        };

        // Clear Mutter/WM defaults so they do not conflict
        this._mutterSettings.set_strv('toggle-tiled-left', []);
        this._mutterSettings.set_strv('toggle-tiled-right', []);
        this._wmSettings.set_strv('maximize', []);
        this._wmSettings.set_strv('unmaximize', []);
        this._wmSettings.set_strv('move-to-monitor-left', []);
        this._wmSettings.set_strv('move-to-monitor-right', []);

        this._boundKeys = [
            'snap-left',
            'snap-right',
            'snap-up',
            'snap-down',
            'move-monitor-left',
            'move-monitor-right',
        ];

        this._boundKeys.forEach(name => {
            Main.wm.addKeybinding(
                name,
                this._settings,
                Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
                Shell.ActionMode.NORMAL,
                this._onKeybinding.bind(this, name)
            );
        });
    }

    disable() {
        this._boundKeys?.forEach(name => Main.wm.removeKeybinding(name));
        this._boundKeys = null;

        // Restore original Mutter/WM bindings
        if (this._savedBindings) {
            this._mutterSettings?.set_strv('toggle-tiled-left', this._savedBindings.mutterLeft);
            this._mutterSettings?.set_strv('toggle-tiled-right', this._savedBindings.mutterRight);
            this._wmSettings?.set_strv('maximize', this._savedBindings.wmUp);
            this._wmSettings?.set_strv('unmaximize', this._savedBindings.wmDown);
            this._wmSettings?.set_strv('move-to-monitor-left', this._savedBindings.wmMonLeft);
            this._wmSettings?.set_strv('move-to-monitor-right', this._savedBindings.wmMonRight);
            this._savedBindings = null;
        }

        this._settings = null;
        this._mutterSettings = null;
        this._wmSettings = null;
    }

    _getSortedMonitors() {
        const mons = Main.layoutManager.monitors;
        const list = mons.map((m, i) => ({
            index: (m.index !== undefined ? m.index : i),
            x: m.x,
            y: m.y,
            width: m.width,
            height: m.height
        }));
        // Sort left-to-right by X coordinate, then Y
        list.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
        return list.map(m => m.index);
    }

    _getWorkArea(monIndex) {
        const ws = global.workspace_manager.get_active_workspace();
        return ws.get_work_area_for_monitor(monIndex);
    }

    _detectSlot(window) {
        if (!window) return null;
        if (window.get_maximized() === Meta.MaximizeFlags.BOTH) {
            return { type: 'maximized', monitorIndex: window.get_monitor() };
        }

        const mon = window.get_monitor();
        const wa = this._getWorkArea(mon);
        const frame = window.get_frame_rect();
        const halfW = Math.floor(wa.width / 2);
        const halfH = Math.floor(wa.height / 2);
        const tol = 24;

        const isLeftX = Math.abs(frame.x - wa.x) <= tol;
        const isRightX = Math.abs((frame.x + frame.width) - (wa.x + wa.width)) <= tol;
        const isTopY = Math.abs(frame.y - wa.y) <= tol;
        const isBottomY = Math.abs((frame.y + frame.height) - (wa.y + wa.height)) <= tol;
        const isHalfW = Math.abs(frame.width - halfW) <= tol;
        const isFullH = Math.abs(frame.height - wa.height) <= tol;
        const isHalfH = Math.abs(frame.height - halfH) <= tol;

        if (isLeftX && isFullH && isHalfW) return { type: 'left', monitorIndex: mon };
        if (isRightX && isFullH && isHalfW) return { type: 'right', monitorIndex: mon };
        if (isLeftX && isTopY && isHalfW && isHalfH) return { type: 'top-left', monitorIndex: mon };
        if (isLeftX && isBottomY && isHalfW && isHalfH) return { type: 'bottom-left', monitorIndex: mon };
        if (isRightX && isTopY && isHalfW && isHalfH) return { type: 'top-right', monitorIndex: mon };
        if (isRightX && isBottomY && isHalfW && isHalfH) return { type: 'bottom-right', monitorIndex: mon };

        if (window._windowsSnapSlot && window._windowsSnapSlot.monitorIndex === mon) {
            return window._windowsSnapSlot;
        }

        return null;
    }

    _applySlot(window, monitorIndex, slotType) {
        const wa = this._getWorkArea(monitorIndex);
        const halfW = Math.floor(wa.width / 2);
        const halfH = Math.floor(wa.height / 2);

        let x = wa.x;
        let y = wa.y;
        let w = halfW;
        let h = wa.height;

        if (slotType === 'left') {
            x = wa.x;
            y = wa.y;
            w = halfW;
            h = wa.height;
        } else if (slotType === 'right') {
            x = wa.x + halfW;
            y = wa.y;
            w = wa.width - halfW;
            h = wa.height;
        } else if (slotType === 'top-left') {
            x = wa.x;
            y = wa.y;
            w = halfW;
            h = halfH;
        } else if (slotType === 'bottom-left') {
            x = wa.x;
            y = wa.y + halfH;
            w = halfW;
            h = wa.height - halfH;
        } else if (slotType === 'top-right') {
            x = wa.x + halfW;
            y = wa.y;
            w = wa.width - halfW;
            h = halfH;
        } else if (slotType === 'bottom-right') {
            x = wa.x + halfW;
            y = wa.y + halfH;
            w = wa.width - halfW;
            h = wa.height - halfH;
        }

        if (window.get_maximized()) {
            window.unmaximize(Meta.MaximizeFlags.BOTH);
        }

        if (window.get_monitor() !== monitorIndex) {
            window.move_to_monitor(monitorIndex);
        }

        window.move_frame(true, x, y);
        window.move_resize_frame(true, x, y, w, h);
        window._windowsSnapSlot = { type: slotType, monitorIndex };
    }

    _restoreFloating(window) {
        if (window._savedFloatingRect) {
            const r = window._savedFloatingRect;
            window.move_frame(true, r.x, r.y);
            window.move_resize_frame(true, r.x, r.y, r.width, r.height);
            window._savedFloatingRect = null;
            window._windowsSnapSlot = null;
        } else {
            const mon = window.get_monitor();
            const wa = this._getWorkArea(mon);
            const w = Math.floor(wa.width * 0.7);
            const h = Math.floor(wa.height * 0.7);
            const x = wa.x + Math.floor((wa.width - w) / 2);
            const y = wa.y + Math.floor((wa.height - h) / 2);
            window.move_frame(true, x, y);
            window.move_resize_frame(true, x, y, w, h);
            window._windowsSnapSlot = null;
        }
    }

    _onKeybinding(name) {
        const window = global.display.focus_window;
        if (!window || !window.allows_move()) return;

        switch (name) {
            case 'snap-right':
                this._onSnapRight(window);
                break;
            case 'snap-left':
                this._onSnapLeft(window);
                break;
            case 'snap-up':
                this._onSnapUp(window);
                break;
            case 'snap-down':
                this._onSnapDown(window);
                break;
            case 'move-monitor-right':
                this._onMoveMonitor(window, 'right');
                break;
            case 'move-monitor-left':
                this._onMoveMonitor(window, 'left');
                break;
        }
    }

    _onSnapRight(window) {
        if (window.get_maximized()) {
            window.unmaximize(Meta.MaximizeFlags.BOTH);
            return;
        }

        const monitors = this._getSortedMonitors();
        const curMon = window.get_monitor();
        const curMonIdx = monitors.indexOf(curMon);
        const curSlot = this._detectSlot(window);

        if (!curSlot) {
            window._savedFloatingRect = window.get_frame_rect();
            this._applySlot(window, curMon, 'right');
        } else if (curSlot.type === 'left' || curSlot.type === 'top-left' || curSlot.type === 'bottom-left') {
            this._applySlot(window, curSlot.monitorIndex, 'right');
        } else if (curSlot.type === 'right' || curSlot.type === 'top-right' || curSlot.type === 'bottom-right') {
            // Already right-tiled on this monitor! Move to next monitor's left edge
            const nextIdx = (curMonIdx + 1) % monitors.length;
            const nextMon = monitors[nextIdx];
            this._applySlot(window, nextMon, 'left');
        }
    }

    _onSnapLeft(window) {
        if (window.get_maximized()) {
            window.unmaximize(Meta.MaximizeFlags.BOTH);
            return;
        }

        const monitors = this._getSortedMonitors();
        const curMon = window.get_monitor();
        const curMonIdx = monitors.indexOf(curMon);
        const curSlot = this._detectSlot(window);

        if (!curSlot) {
            window._savedFloatingRect = window.get_frame_rect();
            this._applySlot(window, curMon, 'left');
        } else if (curSlot.type === 'right' || curSlot.type === 'top-right' || curSlot.type === 'bottom-right') {
            this._applySlot(window, curSlot.monitorIndex, 'left');
        } else if (curSlot.type === 'left' || curSlot.type === 'top-left' || curSlot.type === 'bottom-left') {
            // Already left-tiled on this monitor! Move to previous monitor's right edge
            const prevIdx = (curMonIdx - 1 + monitors.length) % monitors.length;
            const prevMon = monitors[prevIdx];
            this._applySlot(window, prevMon, 'right');
        }
    }

    _onSnapUp(window) {
        const curSlot = this._detectSlot(window);

        if (window.get_maximized()) {
            return;
        }

        if (!curSlot) {
            window._savedFloatingRect = window.get_frame_rect();
            window.maximize(Meta.MaximizeFlags.BOTH);
        } else if (curSlot.type === 'left') {
            this._applySlot(window, curSlot.monitorIndex, 'top-left');
        } else if (curSlot.type === 'right') {
            this._applySlot(window, curSlot.monitorIndex, 'top-right');
        } else if (curSlot.type === 'bottom-left') {
            this._applySlot(window, curSlot.monitorIndex, 'left');
        } else if (curSlot.type === 'bottom-right') {
            this._applySlot(window, curSlot.monitorIndex, 'right');
        } else if (curSlot.type === 'top-left' || curSlot.type === 'top-right') {
            window.maximize(Meta.MaximizeFlags.BOTH);
        }
    }

    _onSnapDown(window) {
        if (window.get_maximized()) {
            window.unmaximize(Meta.MaximizeFlags.BOTH);
            return;
        }

        const curSlot = this._detectSlot(window);

        if (!curSlot) {
            // Windows behavior: Win+Down on floating window minimizes it
            window.minimize();
        } else if (curSlot.type === 'top-left') {
            this._applySlot(window, curSlot.monitorIndex, 'left');
        } else if (curSlot.type === 'top-right') {
            this._applySlot(window, curSlot.monitorIndex, 'right');
        } else if (curSlot.type === 'left') {
            this._applySlot(window, curSlot.monitorIndex, 'bottom-left');
        } else if (curSlot.type === 'right') {
            this._applySlot(window, curSlot.monitorIndex, 'bottom-right');
        } else if (curSlot.type === 'bottom-left' || curSlot.type === 'bottom-right') {
            this._restoreFloating(window);
        }
    }

    _onMoveMonitor(window, direction) {
        const monitors = this._getSortedMonitors();
        const curMon = window.get_monitor();
        const curMonIdx = monitors.indexOf(curMon);
        const targetIdx = direction === 'right'
            ? (curMonIdx + 1) % monitors.length
            : (curMonIdx - 1 + monitors.length) % monitors.length;
        const targetMon = monitors[targetIdx];

        const curSlot = this._detectSlot(window);
        const wasMaximized = window.get_maximized() === Meta.MaximizeFlags.BOTH;

        if (wasMaximized) {
            window.unmaximize(Meta.MaximizeFlags.BOTH);
            window.move_to_monitor(targetMon);
            window.maximize(Meta.MaximizeFlags.BOTH);
        } else if (curSlot && curSlot.type !== 'maximized') {
            this._applySlot(window, targetMon, curSlot.type);
        } else {
            const curWa = this._getWorkArea(curMon);
            const targetWa = this._getWorkArea(targetMon);
            const frame = window.get_frame_rect();

            const relX = (frame.x - curWa.x) / (curWa.width || 1);
            const relY = (frame.y - curWa.y) / (curWa.height || 1);
            const relW = frame.width / (curWa.width || 1);
            const relH = frame.height / (curWa.height || 1);

            const newW = Math.min(Math.floor(relW * targetWa.width), targetWa.width);
            const newH = Math.min(Math.floor(relH * targetWa.height), targetWa.height);
            const newX = Math.min(targetWa.x + Math.floor(relX * targetWa.width), targetWa.x + targetWa.width - newW);
            const newY = Math.min(targetWa.y + Math.floor(relY * targetWa.height), targetWa.y + targetWa.height - newH);

            window.move_to_monitor(targetMon);
            window.move_frame(true, newX, newY);
            window.move_resize_frame(true, newX, newY, newW, newH);
        }
    }
}
