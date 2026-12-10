# Keyboard shortcuts

Every binding on this desktop: GNOME, the local extensions and the scripts in this repo.
`Super+/` shows this file on screen: the `tty@aiyu.local` extension reads its copy, which `gnome/apply.sh` installs.
The Note column marks bindings added with the tty rework (2026-12-09) as *new*, and keys that changed as *moved*.

## Launch
| Keys | Action | Note |
|---|---|---|
| `Super+Return` | Terminal (GNOME Terminal) | new |
| `Ctrl+Alt+T` | Terminal |  |
| `Super+Space` / `Alt+Space` | Command palette (rofi): windows, apps, commands and these shortcuts | `Alt+Space` moved from overview; palette new |
| `Super+Shift+Return` | Scratchpad terminal: drop-down, show / hide, keeps its state | new |
| `Super+B` | Default web browser | new |
| `Super+E` | Files |  |
| `Alt+F2` | Run a command |  |
| `Super` / `Super+S` | Overview and search |  |
| `Super+A` | App grid |  |
| `Super+Ctrl+1..9` | New window of dash app 1..9 |  |

## Windows
| Keys | Action | Note |
|---|---|---|
| `Super+Q` / `Alt+F4` | Close window | `Super+Q` new |
| `Super+F` / `Alt+F10` | Maximise / restore | `Super+F` new |
| `Super+Shift+F` | Fullscreen | new |
| `Super+Minus` | Minimise | moved from `Super+H` |
| `Super+H` / `Super+L` | Focus window to the left / right | new |
| `Super+J` / `Super+K` | Focus next / previous window on this workspace | new |
| `Super+G` | Window hints: type a window's letter to focus it, Esc cancels | new |
| `Super+Left` / `Super+Right` | Snap left / right, then to the next monitor |  |
| `Super+Up` | Maximise |  |
| `Super+Down` | Restore, then minimise |  |
| `Super+Shift+Left/Right/Up/Down` | Move window to the monitor on that side |  |
| `Alt+Tab` / `Super+Tab` | Switch apps (this workspace only) |  |
| `Alt+(key above Tab)` | Switch windows of the same app |  |
| `Alt+Esc` | Cycle windows without the switcher |  |
| `Super+D` | Show desktop (press again to restore) |  |
| `Shift+Alt+Space` | Window menu |  |
| `Alt+F7` / `Alt+F8` | Move / resize with the keyboard |  |

## Workspaces
| Keys | Action | Note |
|---|---|---|
| `Super+1..4` | Go to workspace 1..4 |  |
| `Super+Shift+1..4` | Move window to workspace 1..4 |  |
| `Super+0` / `Super+Shift+End` | Go to / move window to the last workspace |  |
| `Super+PgUp` / `Super+PgDn` | Previous / next workspace |  |
| `Ctrl+Alt+Left` / `Ctrl+Alt+Right` | Previous / next workspace |  |
| `Super+Shift+PgUp/PgDn` | Move window to previous / next workspace |  |
| `Ctrl+Alt+Shift+Left/Right` | Move window to previous / next workspace |  |
| `Super+Ctrl+N` | Add a workspace (max 10) |  |
| `Super+Ctrl+W` | Remove the last workspace |  |
| scroll on `1:app 2 3` tabs | Previous / next workspace |  |

## System
| Keys | Action | Note |
|---|---|---|
| `Super+/` | This shortcut sheet | new |
| `Super+C` | Quick settings | moved from `Super+S` |
| `Super+M` | Notifications and calendar |  |
| `Super+N` | Focus the current notification |  |
| `Ctrl+Alt+L` | Lock screen | moved from `Super+L` |
| `Ctrl+Alt+Delete` | Log out |  |
| `Super+P` | Display layout |  |
| `Ctrl+Brightness` | Brightness of every monitor |  |
| `Super+O` | Rotation lock |  |
| click `cpu mem net` | Open btop |  |
| click track (top bar) | Player cards: one per playing source (title, source, art, ‖/▶); untitled extra Chrome tabs get mute | `+N` = more cards |

## Clipboard and screenshots
| Keys | Action | Note |
|---|---|---|
| `Super+V` | Clipboard history |  |
| `Super+Shift+S` / `Shift+Print` | Freeze screen, drag an area: clipboard + `~/Pictures/Screenshots`; works over open menus; Esc cancels | new behaviour |
| `Print` | Snip screen to clipboard |  |
| `Alt+Print` | Snip window to clipboard |  |
| `Ctrl+Shift+Print` | Snip area to file |  |
| `Ctrl+Print` / `Ctrl+Alt+Print` | Snip screen / window to file |  |
| `Ctrl+Shift+Alt+R` | Screen recording |  |

## Polkit prompt
| Keys | Action | Note |
|---|---|---|
| `Enter` | Authenticate |  |
| `Esc` | Cancel |  |
