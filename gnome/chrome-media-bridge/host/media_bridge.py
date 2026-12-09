#!/usr/bin/python3
"""Chrome native-messaging host: publishes each media tab the extension reports as its own MPRIS player.

Chrome starts this when the extension connects and stops it when Chrome closes (stdin EOF). Messages in:
{"tabs": [{"tab": 12, "title": "...", "url": "https://...", "paused": false}]}. Messages out: {"cmd": "toggle"|
"play"|"pause", "tab": 12}. Each tab gets its own session-bus connection owning
org.mpris.MediaPlayer2.chromebridge.tab<ID>, because MPRIS fixes the object path, so one connection cannot hold two
players. stdout is the Chrome protocol: log to stderr only.
"""
import json
import os
import struct
import sys
from urllib.parse import urlparse

from gi.repository import Gio, GLib

PATH = "/org/mpris/MediaPlayer2"
XML = """<node>
<interface name="org.mpris.MediaPlayer2">
  <method name="Raise"/><method name="Quit"/>
  <property name="CanQuit" type="b" access="read"/><property name="CanRaise" type="b" access="read"/>
  <property name="HasTrackList" type="b" access="read"/><property name="Identity" type="s" access="read"/>
  <property name="DesktopEntry" type="s" access="read"/>
  <property name="SupportedUriSchemes" type="as" access="read"/>
  <property name="SupportedMimeTypes" type="as" access="read"/>
</interface>
<interface name="org.mpris.MediaPlayer2.Player">
  <method name="Next"/><method name="Previous"/><method name="Pause"/><method name="PlayPause"/>
  <method name="Stop"/><method name="Play"/>
  <method name="Seek"><arg name="Offset" type="x" direction="in"/></method>
  <method name="SetPosition"><arg name="TrackId" type="o" direction="in"/><arg name="Position" type="x" direction="in"/></method>
  <method name="OpenUri"><arg name="Uri" type="s" direction="in"/></method>
  <property name="PlaybackStatus" type="s" access="read"/><property name="Rate" type="d" access="read"/>
  <property name="Metadata" type="a{sv}" access="read"/><property name="Volume" type="d" access="read"/>
  <property name="Position" type="x" access="read"/><property name="MinimumRate" type="d" access="read"/>
  <property name="MaximumRate" type="d" access="read"/><property name="CanGoNext" type="b" access="read"/>
  <property name="CanGoPrevious" type="b" access="read"/><property name="CanPlay" type="b" access="read"/>
  <property name="CanPause" type="b" access="read"/><property name="CanSeek" type="b" access="read"/>
  <property name="CanControl" type="b" access="read"/>
</interface>
</node>"""
NODE = Gio.DBusNodeInfo.new_for_xml(XML)
COMMANDS = {"PlayPause": "toggle", "Play": "play", "Pause": "pause", "Stop": "pause"}


def send(msg):
    data = json.dumps(msg).encode()
    sys.stdout.buffer.write(struct.pack("=I", len(data)) + data)
    sys.stdout.buffer.flush()


class Player:
    def __init__(self, tab):
        self.tab = tab["tab"]
        self.info = tab
        addr = Gio.dbus_address_get_for_bus_sync(Gio.BusType.SESSION, None)
        self.conn = Gio.DBusConnection.new_for_address_sync(
            addr, Gio.DBusConnectionFlags.AUTHENTICATION_CLIENT | Gio.DBusConnectionFlags.MESSAGE_BUS_CONNECTION,
            None, None)
        for iface in NODE.interfaces:
            self.conn.register_object(PATH, iface, self._call, self._get, None)
        Gio.bus_own_name_on_connection(self.conn, f"org.mpris.MediaPlayer2.chromebridge.tab{self.tab}",
                                       Gio.BusNameOwnerFlags.NONE, None, None)

    def props(self):
        t = self.info
        host = urlparse(t.get("url", "")).hostname or ""
        meta = {
            "mpris:trackid": GLib.Variant("o", f"/org/mpris/MediaPlayer2/tab{self.tab}"),
            "xesam:title": GLib.Variant("s", t.get("title") or host or "tab"),
            "xesam:artist": GLib.Variant("as", [host.removeprefix("www.")] if host else []),
            "xesam:url": GLib.Variant("s", t.get("url", "")),
        }
        return {
            "org.mpris.MediaPlayer2": {
                "CanQuit": GLib.Variant("b", False), "CanRaise": GLib.Variant("b", False),
                "HasTrackList": GLib.Variant("b", False), "Identity": GLib.Variant("s", "Chrome"),
                "DesktopEntry": GLib.Variant("s", "google-chrome"),
                "SupportedUriSchemes": GLib.Variant("as", []), "SupportedMimeTypes": GLib.Variant("as", []),
            },
            "org.mpris.MediaPlayer2.Player": {
                "PlaybackStatus": GLib.Variant("s", "Paused" if t.get("paused") else "Playing"),
                "Metadata": GLib.Variant("a{sv}", meta), "Rate": GLib.Variant("d", 1.0),
                "Volume": GLib.Variant("d", 1.0), "Position": GLib.Variant("x", 0),
                "MinimumRate": GLib.Variant("d", 1.0), "MaximumRate": GLib.Variant("d", 1.0),
                "CanGoNext": GLib.Variant("b", False), "CanGoPrevious": GLib.Variant("b", False),
                "CanPlay": GLib.Variant("b", True), "CanPause": GLib.Variant("b", True),
                "CanSeek": GLib.Variant("b", False), "CanControl": GLib.Variant("b", True),
            },
        }

    def _get(self, conn, sender, path, iface, prop):
        return self.props()[iface][prop]

    def _call(self, conn, sender, path, iface, method, params, invocation):
        if method in COMMANDS:
            send({"cmd": COMMANDS[method], "tab": self.tab})
        invocation.return_value(None)

    def update(self, tab):
        if tab == self.info:
            return
        self.info = tab
        player = self.props()["org.mpris.MediaPlayer2.Player"]
        changed = {k: player[k] for k in ("PlaybackStatus", "Metadata")}
        self.conn.emit_signal(None, PATH, "org.freedesktop.DBus.Properties", "PropertiesChanged",
                              GLib.Variant("(sa{sv}as)", ("org.mpris.MediaPlayer2.Player", changed, [])))

    def close(self):
        self.conn.close_sync(None)


players = {}
loop = GLib.MainLoop()


def read_exact(n):
    buf = b""
    while len(buf) < n:
        chunk = os.read(0, n - len(buf))
        if not chunk:
            return None
        buf += chunk
    return buf


def on_input(fd, cond):
    head = read_exact(4)
    body = head and read_exact(struct.unpack("=I", head)[0])
    if not body:
        loop.quit()  # Chrome went away
        return False
    tabs = {t["tab"]: t for t in json.loads(body).get("tabs", [])}
    for tid in [t for t in players if t not in tabs]:
        players.pop(tid).close()
    for tid, tab in tabs.items():
        if tid in players:
            players[tid].update(tab)
        else:
            players[tid] = Player(tab)
    return True


if __name__ == "__main__":
    GLib.io_add_watch(0, GLib.IO_IN | GLib.IO_HUP, on_input)
    loop.run()
