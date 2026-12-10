import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const UPDATE_SECONDS = 2;
const GPU_PCI = '/sys/bus/pci/devices/0000:01:00.0';
// Optional root-written override for fan RPMs ("cpu=2400\ngpu=2600"), used when
// the kernel's asus-wmi readout is missing or wrong on this model.
const FAN_OVERRIDE = '/run/thermal-status/fans';
// CPU package watts from RAPL ("cpu=18.35"), written by the same root helper (RAPL is root-only).
const CPU_POWER = '/run/thermal-status/power';
const BATTERY = '/sys/class/power_supply/BAT1';
// power-profiles-daemon drives asus-wmi's platform_profile
// (power-saver → quiet, balanced → balanced, performance → performance),
// which is the same Silent / Balanced / Turbo fan mode as Fn+F5.
const PPD_NAME = 'org.freedesktop.UPower.PowerProfiles';
const PPD_PATH = '/org/freedesktop/UPower/PowerProfiles';
const MODES = [
    {profile: 'power-saver', name: 'Silent', style: 'color: #a6e3a1;'},
    {profile: 'balanced', name: 'Balanced', style: null},
    {profile: 'performance', name: 'Turbo', style: 'color: #fab387; font-weight: bold;'},
];
const WARN_C = 80;
const HOT_C = 90;

const decoder = new TextDecoder();

function readText(path) {
    try {
        const [ok, bytes] = GLib.file_get_contents(path);
        return ok ? decoder.decode(bytes).trim() : null;
    } catch {
        return null;
    }
}

function readInt(path) {
    const text = readText(path);
    if (text === null)
        return null;
    const n = parseInt(text, 10);
    return Number.isNaN(n) ? null : n;
}

// Map of hwmon name -> [dirs]; there can be several with the same name (nvme).
function scanHwmon() {
    const map = new Map();
    const base = '/sys/class/hwmon';
    let dir;
    try {
        dir = GLib.Dir.open(base, 0);
    } catch {
        return map;
    }
    let entry;
    while ((entry = dir.read_name()) !== null) {
        const path = `${base}/${entry}`;
        const name = readText(`${path}/name`);
        if (!name)
            continue;
        if (!map.has(name))
            map.set(name, []);
        map.get(name).push(path);
    }
    dir.close();
    return map;
}

// [{label, path}] for every <prefix>N_input in an hwmon dir.
function listChannels(hwmon, prefix) {
    const out = [];
    for (let i = 1; i <= 32; i++) {
        const input = `${hwmon}/${prefix}${i}_input`;
        if (!GLib.file_test(input, GLib.FileTest.EXISTS))
            continue;
        out.push({label: readText(`${hwmon}/${prefix}${i}_label`) ?? `${prefix}${i}`, path: input});
    }
    return out;
}

const fmtTemp = c => (c === null ? '—' : `${Math.round(c)}°`);
const fmtRpm = r => `${(r / 1000).toFixed(1)}k`;

const ThermalIndicator = GObject.registerClass(
class ThermalIndicator extends PanelMenu.Button {
    _init(ext) {
        super._init(0.5, 'Thermal Status');
        this._ext = ext;
        this._gpuTemp = null;
        this._gpuBusy = false;

        const box = new St.BoxLayout({style_class: 'panel-status-menu-box'});
        const icon = (name, style = null) => new St.Icon({
            gicon: Gio.icon_new_for_string(`${ext.path}/icons/${name}.svg`),
            style_class: 'system-status-icon',
            y_align: Clutter.ActorAlign.CENTER,
            style,
        });
        const label = () => new St.Label({y_align: Clutter.ActorAlign.CENTER});

        this._cpuTempLabel = label();
        this._gpuTempLabel = label();
        this._fanLabel = label();
        this._powerLabel = label();
        this._powerLabel.set_style('margin-left: 6px;');
        this._gpuWatts = null;
        box.add_child(icon('thermal-temp-symbolic'));
        box.add_child(this._cpuTempLabel);
        box.add_child(new St.Label({text: '·', y_align: Clutter.ActorAlign.CENTER, opacity: 140, style: 'margin: 0 2px;'}));
        box.add_child(this._gpuTempLabel);
        box.add_child(icon('thermal-fan-symbolic', 'margin-left: 6px;'));
        box.add_child(this._fanLabel);
        box.add_child(this._powerLabel);
        this.add_child(box);

        this._buildMenu();
        this.menu.connect('open-state-changed', (_menu, open) => {
            if (open)
                this._update();
        });
        this._rescan();
        this._connectPowerProfiles();
        this._update();
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, UPDATE_SECONDS, () => {
            this._update();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _buildMenu() {
        const section = title => {
            const item = new PopupMenu.PopupMenuItem(title, {reactive: false});
            item.label.set_style('font-weight: bold;');
            this.menu.addMenuItem(item);
        };
        const row = () => {
            const item = new PopupMenu.PopupMenuItem('', {reactive: false});
            const value = new St.Label({x_expand: true, x_align: Clutter.ActorAlign.END});
            item.add_child(value);
            this.menu.addMenuItem(item);
            return {item, value};
        };

        section('Temperatures');
        this._tempRows = {cpu: row(), gpu: row()};
        this._tempRows.cpu.item.label.text = 'CPU package';
        this._tempRows.gpu.item.label.text = 'GPU (GTX 1650)';
        this._coreSection = new PopupMenu.PopupMenuSection();
        this.menu.addMenuItem(this._coreSection);
        this._diskSection = new PopupMenu.PopupMenuSection();
        this.menu.addMenuItem(this._diskSection);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        section('Fans');
        this._fanRows = {cpu: row(), gpu: row()};
        this._fanRows.cpu.item.label.text = 'CPU fan';
        this._fanRows.gpu.item.label.text = 'GPU fan';
        this._fanNote = new PopupMenu.PopupMenuItem('', {reactive: false});
        this._fanNote.label.set_style('font-size: 0.85em; opacity: 0.7;');
        this.menu.addMenuItem(this._fanNote);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        section('Power');
        this._powerRows = {cpu: row(), gpu: row(), total: row()};
        this._powerRows.cpu.item.label.text = 'CPU package';
        this._powerRows.gpu.item.label.text = 'GPU';
        this._powerRows.total.item.label.text = 'Laptop';

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        section('Fan mode');
        this._modeItems = new Map();
        for (const mode of MODES) {
            const item = new PopupMenu.PopupMenuItem(mode.name);
            item.connect('activate', () => this._setMode(mode.profile));
            this.menu.addMenuItem(item);
            this._modeItems.set(mode.profile, item);
        }
    }

    _connectPowerProfiles() {
        this._cancellable = new Gio.Cancellable();
        Gio.DBusProxy.new_for_bus(Gio.BusType.SYSTEM, Gio.DBusProxyFlags.NONE, null,
            PPD_NAME, PPD_PATH, PPD_NAME, this._cancellable, (_o, res) => {
                try {
                    this._ppd = Gio.DBusProxy.new_for_bus_finish(res);
                } catch (e) {
                    if (!e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        logError(e, 'thermal-status: power-profiles-daemon unavailable');
                    return;
                }
                this._ppdSignal = this._ppd.connect('g-properties-changed', () => this._syncMode());
                this._syncMode();
            });
    }

    _syncMode() {
        const active = this._ppd?.get_cached_property('ActiveProfile')?.unpack() ?? null;
        const mode = MODES.find(m => m.profile === active);
        // The mode is shown as the fan label's colour; its name only when there is no RPM.
        this._mode = mode;
        this._fanLabel.set_style(mode?.style ?? null);
        this._showFan();
        for (const [profile, item] of this._modeItems)
            item.setOrnament(profile === active ? PopupMenu.Ornament.DOT : PopupMenu.Ornament.NONE);
    }

    // Fastest fan as "5.6k" (both are in the menu). asus-wmi on this TUF always reads 0,
    // so with no real RPM fall back to the Silent / Balanced / Turbo name.
    _showFan() {
        const top = Math.max(this._fans?.cpu ?? 0, this._fans?.gpu ?? 0);
        this._fanLabel.text = top > 0 ? fmtRpm(top) : (this._mode?.name ?? '');
    }

    _setMode(profile) {
        this._ppd?.call('org.freedesktop.DBus.Properties.Set',
            new GLib.Variant('(ssv)', [PPD_NAME, 'ActiveProfile', new GLib.Variant('s', profile)]),
            Gio.DBusCallFlags.NONE, -1, null, (proxy, res) => {
                try {
                    proxy.call_finish(res);
                } catch (e) {
                    logError(e, `thermal-status: failed to set ${profile}`);
                }
            });
    }

    _rescan() {
        const hw = scanHwmon();
        const core = hw.get('coretemp')?.[0];
        const coreChannels = core ? listChannels(core, 'temp') : [];
        this._cpuPackage = coreChannels.find(c => c.label.startsWith('Package'))?.path ?? coreChannels[0]?.path ?? null;

        this._coreSection.removeAll();
        this._coreRows = coreChannels.filter(c => c.label.startsWith('Core')).map(c => {
            const item = new PopupMenu.PopupMenuItem(`    ${c.label}`, {reactive: false});
            const value = new St.Label({x_expand: true, x_align: Clutter.ActorAlign.END});
            item.add_child(value);
            this._coreSection.addMenuItem(item);
            return {path: c.path, value};
        });

        this._diskSection.removeAll();
        this._diskRows = (hw.get('nvme') ?? []).map((dir, i) => {
            const item = new PopupMenu.PopupMenuItem(`NVMe ${i + 1}`, {reactive: false});
            const value = new St.Label({x_expand: true, x_align: Clutter.ActorAlign.END});
            item.add_child(value);
            this._diskSection.addMenuItem(item);
            return {path: `${dir}/temp1_input`, value};
        });

        // asus-wmi labels its channels cpu_fan / gpu_fan (/ mid_fan on some models).
        this._fanPaths = {cpu: null, gpu: null};
        for (const dir of hw.get('asus') ?? []) {
            for (const ch of listChannels(dir, 'fan')) {
                if (ch.label === 'cpu_fan')
                    this._fanPaths.cpu = ch.path;
                else if (ch.label === 'gpu_fan')
                    this._fanPaths.gpu = ch.path;
            }
        }
    }

    _readFans() {
        const override = readText(FAN_OVERRIDE);
        if (override !== null) {
            const fans = {cpu: null, gpu: null};
            for (const line of override.split('\n')) {
                const [key, val] = line.split('=');
                if (key in fans && val !== undefined)
                    fans[key] = parseInt(val, 10);
            }
            return {fans, source: 'EC helper'};
        }
        return {
            fans: {
                cpu: this._fanPaths.cpu ? readInt(this._fanPaths.cpu) : null,
                gpu: this._fanPaths.gpu ? readInt(this._fanPaths.gpu) : null,
            },
            source: 'asus-wmi',
        };
    }

    _refreshGpuTemp() {
        // Don't wake the dGPU just to read its temperature.
        if (readText(`${GPU_PCI}/power/runtime_status`) !== 'active') {
            this._gpuTemp = null;
            this._gpuWatts = 0; // suspended dGPU draws ~nothing
            this._gpuAsleep = true;
            return;
        }
        this._gpuAsleep = false;
        if (this._gpuBusy)
            return;
        this._gpuBusy = true;
        try {
            const proc = Gio.Subprocess.new(
                ['nvidia-smi', '--query-gpu=temperature.gpu,power.draw', '--format=csv,noheader,nounits'],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            proc.communicate_utf8_async(null, null, (p, res) => {
                this._gpuBusy = false;
                try {
                    const [, out] = p.communicate_utf8_finish(res);
                    const [t, w] = out.split(',').map(v => parseFloat(v));
                    this._gpuTemp = Number.isNaN(t) ? null : Math.round(t);
                    this._gpuWatts = Number.isNaN(w) ? null : w;
                } catch {
                    this._gpuTemp = null;
                    this._gpuWatts = null;
                }
            });
        } catch {
            this._gpuBusy = false;
            this._gpuTemp = null;
        }
    }

    _colorize(label, c) {
        if (c !== null && c >= HOT_C)
            label.set_style('color: #f38ba8; font-weight: bold;');
        else if (c !== null && c >= WARN_C)
            label.set_style('color: #f9e2af;');
        else
            label.set_style(null);
    }

    _update() {
        if (this._cpuPackage && !GLib.file_test(this._cpuPackage, GLib.FileTest.EXISTS))
            this._rescan();

        const milli = p => {
            const v = readInt(p);
            return v === null ? null : v / 1000;
        };

        const cpu = this._cpuPackage ? milli(this._cpuPackage) : null;
        this._refreshGpuTemp();
        const gpu = this._gpuTemp;

        this._cpuTempLabel.text = fmtTemp(cpu);
        this._gpuTempLabel.text = this._gpuAsleep ? 'off' : fmtTemp(gpu);
        this._colorize(this._cpuTempLabel, cpu);
        this._colorize(this._gpuTempLabel, gpu);

        const {fans, source} = this._readFans();
        this._fans = fans;
        this._showFan();

        // On battery its discharge rate is the whole laptop's draw; on AC only CPU + GPU are measurable.
        const cpuW = parseFloat(readText(CPU_POWER)?.split('=')[1] ?? '');
        const cpuWatts = Number.isNaN(cpuW) ? null : cpuW;
        const discharging = readText(`${BATTERY}/status`) === 'Discharging';
        const amps = readInt(`${BATTERY}/current_now`), volts = readInt(`${BATTERY}/voltage_now`);
        const batteryWatts = discharging && amps && volts ? amps * volts / 1e12 : null;
        const partsWatts = cpuWatts === null ? null : cpuWatts + (this._gpuWatts ?? 0);
        const watts = batteryWatts ?? partsWatts;
        this._powerLabel.text = watts === null ? '' : `${Math.round(watts)}W`;
        this._powerLabel.visible = watts !== null;

        if (!this.menu.isOpen)
            return;

        this._tempRows.cpu.value.text = cpu === null ? '—' : `${cpu.toFixed(0)} °C`;
        this._tempRows.gpu.value.text = this._gpuAsleep ? 'suspended' : (gpu === null ? '—' : `${gpu} °C`);
        for (const r of this._coreRows) {
            const v = milli(r.path);
            r.value.text = v === null ? '—' : `${v.toFixed(0)} °C`;
        }
        for (const r of this._diskRows) {
            const v = milli(r.path);
            r.value.text = v === null ? '—' : `${v.toFixed(0)} °C`;
        }

        const rpmText = r => (r === null ? 'no sensor' : `${r} RPM`);
        this._fanRows.cpu.value.text = rpmText(fans.cpu);
        this._fanRows.gpu.value.text = rpmText(fans.gpu);
        this._fanNote.label.text = `source: ${source}`;
        const w = v => (v === null ? '—' : `${v.toFixed(1)} W`);
        this._powerRows.cpu.value.text = w(cpuWatts);
        this._powerRows.gpu.value.text = this._gpuAsleep ? 'suspended' : w(this._gpuWatts);
        this._powerRows.total.value.text = batteryWatts !== null ? `${w(batteryWatts)} (battery)`
            : partsWatts !== null ? `≥ ${w(partsWatts)} (on AC: CPU + GPU only)` : '—';
    }

    destroy() {
        if (this._timer) {
            GLib.source_remove(this._timer);
            this._timer = 0;
        }
        this._cancellable?.cancel();
        if (this._ppdSignal)
            this._ppd.disconnect(this._ppdSignal);
        this._ppd = null;
        super.destroy();
    }
});

export default class ThermalStatusExtension extends Extension {
    enable() {
        this._indicator = new ThermalIndicator(this);
        Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'right');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
