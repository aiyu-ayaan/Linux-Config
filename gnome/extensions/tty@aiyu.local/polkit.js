// GNOME's admin password prompt (polkit agent dialog) restyled as a terminal sudo prompt:
//
//   [sudo] authentication required
//   $ polkit org.freedesktop.policykit.exec
//   # Authentication is needed to run `/usr/bin/bash' as the super user
//   aiyu@host
//   > ••••••••
//   [esc] cancel                            [enter] authenticate
//
// The dialog class is private to polkitAgent.js, so it is recognised when it opens:
// an AuthenticationDialog is the only ModalDialog with actionId, _passwordEntry and _userAvatar.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';

export function isPolkitDialog(d) {
    return d.actionId !== undefined && !!d._passwordEntry && !!d._userAvatar;
}

function ttyfy(d) {
    d.add_style_class_name('tty-auth');
    const header = d.contentLayout.get_first_child(); // Dialog.MessageDialogContent
    header.title = '[sudo] authentication required';
    header.description = `# ${d.message}`;
    header.insert_child_at_index(new St.Label({style_class: 'tty-auth-cmd', text: `$ polkit ${d.actionId}`}), 1);

    d._userAvatar.hide();
    d._userLabel.hide();
    const user = d._identityToAuth?.get_name?.() ?? GLib.get_user_name();
    d._userAvatar.get_parent().add_child(new St.Label({
        style_class: 'tty-auth-user',
        text: `${user}@${GLib.get_host_name()}`,
    }));
    d._passwordEntry.x_align = Clutter.ActorAlign.FILL;
    d._passwordEntry.set_primary_icon(new St.Label({style_class: 'tty-auth-caret', text: '>'}));

    d._cancelButton.label = '[esc] cancel';
    d._okButton.label = '[enter] authenticate';
}

export function patchPolkit(injections) {
    injections.overrideMethod(ModalDialog.ModalDialog.prototype, 'open', original => function (...args) {
        if (!this._ttyStyled && isPolkitDialog(this)) {
            this._ttyStyled = true;
            try {
                ttyfy(this);
            } catch (e) {
                logError(e, 'tty: polkit dialog'); // the stock dialog still works
            }
        }
        return original.apply(this, args);
    });
}
