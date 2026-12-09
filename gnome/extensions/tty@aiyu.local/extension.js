// tty: GNOME Shell as one terminal-style, keyboard-driven environment.
// Look lives in stylesheet.css (loaded by the shell); behaviour in the modules below.
import {Extension, InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import {Statusline} from './statusline.js';
import {Keys} from './keys.js';
import {Overview} from './overview.js';
import {Snip} from './snip.js';
import {patchPolkit} from './polkit.js';

export default class Tty extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._injections = new InjectionManager();
        patchPolkit(this._injections);
        this._statusline = new Statusline(this._settings);
        this._keys = new Keys(this._settings, this.path);
        this._overview = new Overview();
        this._snip = new Snip(this._settings);
    }

    disable() {
        this._snip.destroy();
        this._overview.destroy();
        this._keys.destroy();
        this._statusline.destroy();
        this._injections.clear();
        this._snip = this._overview = this._keys = this._statusline = this._injections = this._settings = null;
    }
}
