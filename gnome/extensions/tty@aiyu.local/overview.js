// Overview (Super) as a prompt: "$ type to search · ↵ open · tab move · esc back" with a $ instead of the magnifier.
// The rest of the overview look is in stylesheet.css.
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export class Overview {
    constructor() {
        this._entry = Main.overview.searchEntry;
        this._hint = this._entry.hint_text;
        this._icon = this._entry.get_primary_icon();
        this._entry.set_primary_icon(new St.Label({style_class: 'tty-prompt', text: '$'}));
        this._entry.hint_text = 'type to search  ·  ↵ open  ·  tab move  ·  esc back';
        this._entry.add_style_class_name('tty-search');
    }

    destroy() {
        this._entry.remove_style_class_name('tty-search');
        this._entry.hint_text = this._hint;
        this._entry.set_primary_icon(this._icon);
    }
}
