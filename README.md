# Linux Config

Personal Linux setup kits and notes (Linux Mint / Cinnamon / GNOME on X11). Each kit is self-contained:
copy the folder to another machine and run its installer. No root needed unless noted.

**Website: [aiyu-ayaan.github.io/Linux-Config](https://aiyu-ayaan.github.io/Linux-Config/)**: each kit with a demo you can
drive, a Learn page that teaches Linux and Vim in short stages, and a full tutorial for the Neovim kit. Source in
[`site/`](site/) (React + TypeScript, `npm run dev`); deployed by `.github/workflows/pages.yml`.

## Desktop

![My desktop: GNOME on X11 with a blurred compact top bar, media controls, Vitals and a dock](docs/images/desktop.jpg)

Primary monitor of the current setup (GNOME 46 on X11, Linux Mint 22.3): compact blurred top bar with media controls, system monitor, sound and brightness menus, and the dock. Reapplied by [`gnome/apply.sh`](gnome/README.md).

## Contents

| Path | What it is |
|---|---|
| [`zsh/`](zsh/README.md) | Zsh kit: Oh My Zsh, Powerlevel10k, autosuggestions, autocomplete, fast-syntax-highlighting, fzf / eza / bat / zoxide, FiraCode Nerd Font. Also the WhiteSur dark theme, Win11 icons and a Windows-style taskbar (`zsh/desktop/`). |
| [`clipsnip/`](clipsnip/README.md) | Windows-style clipboard history (**Win+V**) and snipping (**Win+Shift+S**) for X11. Shortcut backends for GNOME, Cinnamon and Xfce. |
| [`catppuccin/`](catppuccin/README.md) | Catppuccin Mocha theme for btop, bat and VS Code (fzf and the terminal are in the zsh kit). `catppuccin/apply.sh` installs it. |
| [`gnome/`](gnome/README.md) | GNOME kit: dark theme, Papirus icons, cursor, title buttons, terminal-style shell (`tty`: Catppuccin Mocha monospace theme, statusline top bar, sudo-style polkit prompt, `Super+H/J/K/L` focus keys, `Super+/` shortcut sheet), GTK3/GTK4 Catppuccin styling, workspaces (`ws-add` / `ws-close`) with per-workspace app isolation (local extension `workspace-isolation`), top-bar sound menu (volume + output switcher) and brightness menu for the laptop panel and DDC/CI monitors (local extensions), tiling, apps open on the primary monitor (local extension `open-on-primary`), touchpad gestures (touchegg), power-profile switching and low-battery warnings, autostart entries. `gnome/apply.sh` reapplies it. |
| [`nvim/`](nvim/README.md) | Neovim set up like the VS Code config: explorer on the right, tabs, terminal panel, Catppuccin Mocha, LSP completion for Java, Python, Rust, Go, React, Kotlin/Android, format on save, auto-save, pkexec save for root files. Keys in [`nvim/shortcuts.md`](nvim/shortcuts.md). `bash nvim/install.sh` (latest Neovim into `~/.local`). |
| [`site/`](site/) | The website: kit showcase, Learn page (pretend shell and a small Vim, tested in `npm test`), Neovim tutorial, intro film made with HyperFrames (`site/film/`). |
| [`shortcut.md`](shortcut.md) | Every keyboard shortcut on the desktop. `Super+/` shows it on screen. |
| [`perf/`](perf/README.md) | System performance (root): zram swap, earlyoom against out-of-memory freezes, 3 s GRUB menu, optional `mitigations=off`; notes on what is already maxed and on thermal throttling. `sudo bash perf/apply.sh`. |
| [`docs/hybrid-gpu-monitors.md`](docs/hybrid-gpu-monitors.md) | Intel + NVIDIA laptop with external monitors: `prime-select nvidia` on X11 (and the Wayland udev alternative), login screen and new apps on the primary monitor. |
| [`docs/linuxfiles-storage.md`](docs/linuxfiles-storage.md) | Anaconda, Android SDK / AVDs and the Gradle home moved to the U_U drive behind symlinks; the fstab line that mounts it by UUID; conda channel fix. |
| [`docs/gnome-workspaces.md`](docs/gnome-workspaces.md) | GNOME workspace shortcuts and Fedora-style tweaks applied with `gsettings`, plus undo commands. |

## Quick start

    # Shell (needs zsh git curl tar)
    bash zsh/install.sh && exec zsh

    # Clipboard history + snipping (needs python3-gi gir1.2-gtk-3.0)
    bash clipsnip/install.sh

    # Optional: desktop theme, icons and taskbar (Cinnamon)
    bash zsh/desktop/install-desktop.sh

    # Neovim, VS Code-style (pkexec only for missing apt packages)
    bash nvim/install.sh

    # Catppuccin theme for btop, bat, VS Code
    bash catppuccin/apply.sh

    # GNOME settings: dark theme, workspaces, shortcuts
    bash gnome/apply.sh

    # System performance (root): zram, earlyoom, faster boot menu
    sudo bash perf/apply.sh

Installers are safe to re-run. See each kit's README for options such as `--uninstall`, `--purge` and `--shortcuts`
(clipsnip), and for restoring the previous look (`zsh/desktop/restore-old-look.sh`).

## Notes

- `zsh/oh-my-zsh/`, `zsh/custom/` and `zsh/desktop/src/` hold third-party projects (Oh My Zsh, plugins,
  Powerlevel10k, WhiteSur) that the installers download or use. They keep their own licenses.
- `zsh/config/local.zsh` is machine-specific (shared drive UUID); edit it on other machines.
- The `mount-shared` autostart entry and the wallpaper are machine-specific too (see `gnome/README.md`).
