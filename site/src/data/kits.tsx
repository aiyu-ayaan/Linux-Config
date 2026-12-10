import type { ReactNode } from 'react'
import TermDemo from '../components/TermDemo'
import ClipDemo from '../components/ClipDemo'
import NvimDemo from '../components/NvimDemo'
import Palette from '../components/Palette'
import desktop from '../../../docs/images/desktop.jpg'

export type Kit = {
  path: string
  name: string
  what: string
  facts: string[]
  install: string
  demo: ReactNode
  doc: string
}

const GH = 'https://github.com/aiyu-ayaan/Linux-Config/blob/master/'

export const KITS: Kit[] = [
  {
    path: 'gnome/',
    name: 'tty, a terminal-style GNOME',
    what: 'GNOME 46 reworked into one keyboard-driven shell: a statusline instead of a top bar, Catppuccin Mocha everywhere, and a sudo-style password prompt.',
    facts: [
      'Super+H/J/K/L moves focus, Super+G puts a letter on every window',
      'Super+Shift+Return drops a scratchpad terminal that keeps its state',
      'media cards for every playing Chrome tab, cpu, mem, net and fan RPM as text',
      'workspaces that keep their apps to themselves',
    ],
    install: 'bash gnome/apply.sh',
    doc: GH + 'gnome/README.md',
    demo: (
      <figure className="shot">
        <img src={desktop} alt="The desktop: a thin statusline with workspace tabs, media and system readouts on top, windows below, a dock at the bottom." loading="lazy" />
        <figcaption>The primary monitor as it runs today. Press Super+/ on the real thing for every key.</figcaption>
      </figure>
    ),
  },
  {
    path: 'nvim/',
    name: 'Neovim that keeps your VS Code hands',
    what: 'The VS Code layout and keys on top of real Vim: explorer on the right, tabs, a terminal panel, language servers for seven languages, format and save on their own.',
    facts: [
      'Ctrl+S, Ctrl+P, Ctrl+B, Ctrl+/, F2, F12 do what you expect',
      'Java, Python, Rust, Go, React, Kotlin and Lua servers through Mason',
      'Alt+Z runs the current file, Space g g opens lazygit',
      'root-owned files save through a polkit dialog, no sudo',
    ],
    install: 'bash nvim/install.sh',
    doc: '#/learn/neovim',
    demo: <NvimDemo />,
  },
  {
    path: 'zsh/',
    name: 'A shell that finishes your sentences',
    what: 'Oh My Zsh with Powerlevel10k, grey suggestions from history, live completion and fuzzy everything. One script, no sudo.',
    facts: [
      'Ctrl+R searches history with a preview, Ctrl+T picks a file, Alt+C picks a folder',
      'z jumps to folders you use, ll and lt list with icons',
      'lazygit on lg, yazi on y, bat with syntax colours',
    ],
    install: 'bash zsh/install.sh && exec zsh',
    doc: GH + 'zsh/README.md',
    demo: (
      <TermDemo
        label="zsh"
        lines={[
          { cmd: 'z nvim' },
          { out: '~/ai/nvim', tone: 'dim' },
          { cmd: 'll', dir: '~/ai/nvim' },
          { out: ' config/       install.sh   README.md   shortcuts.md', tone: 'accent' },
          { cmd: 'bat install.sh | head -3', dir: '~/ai/nvim' },
          { out: '#!/usr/bin/env bash', tone: 'dim' },
          { out: '# Neovim kit: latest Neovim release into ~/.local, config linked from this repo, plugins,', tone: 'dim' },
          { out: '# language servers and parsers installed headless.', tone: 'dim' },
        ]}
      />
    ),
  },
  {
    path: 'clipsnip/',
    name: 'Clipboard history and snipping',
    what: 'Win+V history and Win+Shift+S snipping for X11, the two Windows habits worth keeping. Backends for GNOME, Cinnamon and Xfce.',
    facts: [
      'Win+Shift+S freezes the screen, even over open menus',
      'snips go to the clipboard and ~/Pictures/Screenshots',
      'history survives reboots; --purge forgets it',
    ],
    install: 'bash clipsnip/install.sh',
    doc: GH + 'clipsnip/README.md',
    demo: <ClipDemo />,
  },
  {
    path: 'catppuccin/',
    name: 'One palette for every tool',
    what: 'Catppuccin Mocha across btop, bat, delta, lazygit, yazi, rofi, eza, Qt, GTK and the terminal, so nothing on screen clashes.',
    facts: ['one script, no root, safe to re-run', 'VS Code gets the theme installed, not forced'],
    install: 'bash catppuccin/apply.sh',
    doc: GH + 'catppuccin/README.md',
    demo: <Palette />,
  },
  {
    path: 'perf/',
    name: 'No more out-of-memory freezes',
    what: 'zram swap, earlyoom and a 3 s boot menu for a laptop that had no swap at all. Every change has an --undo.',
    facts: [
      'zram compresses idle pages in RAM about 3:1 and never touches the SSD',
      'earlyoom closes the biggest tab before the desktop locks up',
      'notes on what is already at its limit: the real ceiling is heat',
    ],
    install: 'sudo bash perf/apply.sh',
    doc: GH + 'perf/README.md',
    demo: (
      <TermDemo
        label="perf"
        lines={[
          { cmd: 'zramctl' },
          { out: 'NAME       ALGORITHM DISKSIZE  DATA COMPR TOTAL' },
          { out: '/dev/zram0 zstd          16G  2.9G  958M  1.0G', tone: 'ok' },
          { cmd: 'systemctl is-active earlyoom' },
          { out: 'active', tone: 'ok' },
          { cmd: "grep -h . /sys/devices/system/cpu/cpu0/thermal_throttle/package_throttle_total_time_ms" },
          { out: '695112', tone: 'warn' },
          { out: '# 11 minutes at 100 °C in 2 h: clean the fans, not the kernel', tone: 'dim' },
        ]}
      />
    ),
  },
]
