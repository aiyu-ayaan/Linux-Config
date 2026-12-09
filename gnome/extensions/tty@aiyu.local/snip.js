// Super+Shift+S, Windows Snipping Tool style: the screen freezes (open menus included), dims, you drag a box, and on
// release it is copied to the clipboard and saved to ~/Pictures/Screenshots with a notification. Esc cancels.
// No toolbar and no resize handles: GNOME's SelectArea (the plain rubber band) on top of a frozen frame.
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Screenshot from 'resource:///org/gnome/shell/ui/screenshot.js';

export class Snip {
    constructor(settings) {
        // ActionMode.ALL: works while a top-bar menu, the overview or a dialog is open
        Main.wm.addKeybinding('snip-area', settings, Meta.KeyBindingFlags.NONE, Shell.ActionMode.ALL,
            () => this._run().catch(e => logError(e, 'tty: snip')));
    }

    async _run() {
        if (this._busy)
            return;
        this._busy = true;
        let frozen = null;
        try {
            const [content, scale] = await new Shell.Screenshot().screenshot_stage_to_content();
            frozen = new St.Widget({content, width: global.stage.width, height: global.stage.height});
            frozen.add_child(new St.Widget({style_class: 'tty-snip-dim',
                width: global.stage.width, height: global.stage.height}));
            Main.uiGroup.add_child(frozen);
            Main.uiGroup.set_child_above_sibling(frozen, null);

            const area = await new Screenshot.SelectArea().selectAsync(); // null on Esc
            frozen.destroy();
            frozen = null;
            if (!area || area.width < 4 || area.height < 4)
                return;
            await Screenshot.captureScreenshot(content.get_texture(),
                [area.x, area.y, area.width, area.height].map(v => Math.round(v * scale)), scale, null);
        } finally {
            frozen?.destroy();
            this._busy = false;
        }
    }

    destroy() {
        Main.wm.removeKeybinding('snip-area');
    }
}
