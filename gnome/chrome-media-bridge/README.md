# Chrome media bridge

Chrome publishes only one media player (MPRIS) for all its tabs, so the tty top bar could show only one titled card.
This bridge publishes every tab that plays media as its own player: each gets a card with its title, site and a
real play/pause button.

- `extension/`: Manifest V3 extension. It tracks tabs once they become audible, checks the page's main `<video>` /
  `<audio>` every 2 s, and plays or pauses it on request. Its fixed `key` gives the ID in `extension-id.txt`.
- `host/media_bridge.py`: native-messaging host Chrome starts on connect. One session-bus connection per tab owns
  `org.mpris.MediaPlayer2.chromebridge.tab<ID>`. It writes no files and opens no network sockets.
- `install.sh`: registers the host for Chrome and Chromium (`~/.config/*/NativeMessagingHosts/`). `gnome/apply.sh`
  runs it.

## Setup, once

1. `./install.sh` (or `gnome/apply.sh`).
2. In Chrome open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, pick
   `gnome/chrome-media-bridge/extension`. The ID shown must be `ggiagdfkkcdneiapheeigbelnilfobho`.

While the bridge runs, the tty media menu hides Chrome's own player, which would duplicate one tab.

Permissions: `tabs` (titles and URLs), `scripting` with all sites (to read and toggle the page's media element), and
`nativeMessaging`. Tab titles reach the local session bus, as Chrome's own player already does for one tab.

Undo: remove the extension in `chrome://extensions` and delete `~/.config/google-chrome/NativeMessagingHosts/com.aiyu.media_bridge.json`
(and the Chromium copy).
