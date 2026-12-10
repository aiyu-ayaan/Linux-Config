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

## Neovim: this kit (VS Code keys)
Full kit list: `nvim/shortcuts.md`. Note *kit* = added by this config, blank = built into Vim. The kit replaces Vim's `Ctrl+A`, `Ctrl+B`, `Ctrl+F`, `Ctrl+W`, `Shift+H` and `Shift+L`.
| Keys | Action | Note |
|---|---|---|
| `Space` (wait) | Menu of every Space shortcut | kit |
| `Ctrl+S` | Save and format | kit |
| `Ctrl+P` | Go to file | kit |
| `F1` / `Space p` | Command palette | kit |
| `Ctrl+B` | Toggle file explorer (right side) | kit |
| `Ctrl+\` | Toggle terminal panel | kit |
| `Alt+Z` | Run the current file | kit |
| `Shift+L` / `Shift+H` | Next / previous tab | kit |
| `Space 1..9` | Go to tab 1..9 | kit |
| `Ctrl+W` | Close tab | kit |
| `Ctrl+/` | Toggle comment | kit |
| `Alt+Up` / `Alt+Down` | Move line up / down | kit |
| `Shift+Alt+F` | Format document | kit |
| `Space W` | Save a root-owned file (pkexec) | kit |
| `Space x x` | Problems list | kit |
| `Space g g` | Lazygit | kit |
| `Space f k` | Search every key binding | kit |

## Neovim: modes
| Keys | Action | Note |
|---|---|---|
| `Esc` | Back to normal mode (where keys are commands) |  |
| `i` / `a` | Insert before / after the cursor |  |
| `I` / `A` | Insert at line start / end |  |
| `o` / `O` | New line below / above and insert |  |
| `v` / `V` | Select characters / whole lines |  |
| `Ctrl+V` | Select a block (columns) |  |
| `R` | Overwrite mode |  |
| `:` | Command line (`:w`, `:q`, `:help` ...) |  |

## Neovim: move
| Keys | Action | Note |
|---|---|---|
| `h` `j` `k` `l` | Left, down, up, right |  |
| `w` / `b` / `e` | Next word / back a word / end of word |  |
| `0` / `^` / `$` | Line start / first character / line end |  |
| `gg` / `G` | Top / bottom of the file |  |
| `42G` or `:42` | Go to line 42 |  |
| `Ctrl+D` / `Ctrl+U` | Half a page down / up |  |
| `{` / `}` | Previous / next blank line (paragraph) |  |
| `%` | Jump to the matching bracket |  |
| `f x` / `t x` | Jump to / just before character x on the line |  |
| `;` / `,` | Repeat the last f / t forward / back |  |
| `zz` / `zt` / `zb` | Scroll so the cursor line is centre / top / bottom |  |
| `Ctrl+O` / `Ctrl+I` | Jump back / forward (like Alt+Left / Alt+Right) |  |
| `gf` | Open the file path under the cursor |  |

## Neovim: edit
| Keys | Action | Note |
|---|---|---|
| `x` | Delete the character |  |
| `dd` / `D` | Delete (cut) the line / to the line end |  |
| `cc` / `C` | Change the line / to the line end |  |
| `yy` | Copy the line (system clipboard) |  |
| `p` / `P` | Paste after / before |  |
| `u` / `Ctrl+R` | Undo / redo |  |
| `.` | Repeat the last change |  |
| `r x` | Replace the character with x |  |
| `J` | Join the next line onto this one |  |
| `>>` / `<<` | Indent / outdent the line |  |
| `~` | Toggle case of the character |  |
| `gUiw` / `guiw` | Word to UPPER / lower case |  |
| `=ap` / `gg=G` | Re-indent paragraph / whole file |  |
| `"_dd` | Delete a line without copying it |  |
| `ddp` | Swap the line with the one below |  |

## Neovim: operator + target
Combine a verb (`d` delete, `c` change, `y` copy, `v` select) with a target. `i` = inside, `a` = around (includes the quotes, brackets or space).
| Keys | Action | Note |
|---|---|---|
| `dw` / `cw` / `yw` | Delete / change / copy to the next word |  |
| `diw` / `ciw` / `yiw` | Delete / change / copy the word under the cursor |  |
| `ci"` / `da"` | Change inside quotes / delete quotes and all |  |
| `ci(` / `ci{` / `ci[` | Change inside brackets (arguments, a block, an index) |  |
| `cit` / `dat` | Change inside an HTML or JSX tag / delete the tag |  |
| `dap` / `yap` | Delete / copy a paragraph or function block |  |
| `d$` / `dG` / `dgg` | Delete to line end / file end / file start |  |
| `3dd` / `5j` | A count repeats: delete 3 lines, move 5 down |  |

## Neovim: find and replace
| Keys | Action | Note |
|---|---|---|
| `/text` then `Enter` | Search forward in the file |  |
| `?text` | Search backward |  |
| `n` / `N` | Next / previous match |  |
| `*` / `#` | Next / previous match of the word under the cursor |  |
| `Esc` | Clear search highlight | kit |
| `Ctrl+F` | Fuzzy find in this file | kit |
| `Space f f` / `Ctrl+P` | Find a file by name | kit |
| `Space f g` | Search text in every file (ripgrep) | kit |
| `Space f w` | Search the word under the cursor in every file | kit |
| `Space f r` / `Space f b` | Recent files / open tabs | kit |
| `Space f s` | Jump to a function or class in this file | kit |
| `:%s/old/new/g` | Replace in the whole file |  |
| `:%s/old/new/gc` | Replace, confirming each one (y / n / a / q) |  |
| `:s/old/new/g` | Replace in the selected lines (select, then `:`) |  |
| `:%s/\<old\>/new/g` | Replace whole words only |  |
| `:g/text/d` | Delete every line containing text |  |
| `Space f g`, then `Ctrl+Q` | Send search results to the quickfix list | kit |
| `:cdo s/old/new/g` then `:wa` | Replace across every quickfix match, save all |  |
| `:cnext` / `:cprev` | Next / previous quickfix match |  |

## Neovim: files and tabs
| Keys | Action | Note |
|---|---|---|
| `:w` / `:wa` | Save / save all |  |
| `:q` / `:qa` | Close window / quit all |  |
| `:wq` or `ZZ` | Save and close |  |
| `:q!` / `:e!` | Quit / reload, throwing away changes |  |
| `:e path` | Open or create a file |  |
| `Ctrl+^` | Switch to the previous file |  |
| `:ls` / `:b name` | List open files / switch to one by name |  |
| `:SudoWrite` | Save as root through pkexec | kit |

## Neovim: explorer (Ctrl+B)
| Keys | Action | Note |
|---|---|---|
| `Enter` | Open file / expand or collapse folder | kit |
| `C` / `z` | Collapse this folder / collapse all | kit |
| `Backspace` | Go up to the parent folder | kit |
| `P` | Preview the file without opening it | kit |
| `a` | New file (end the name with / for a folder) | kit |
| `r` / `d` | Rename / delete | kit |
| `y` / `x` / `p` | Copy / cut / paste | kit |
| `c` / `m` | Copy / move to a path you type | kit |
| `H` | Show or hide hidden files | kit |
| `/` | Filter the tree | kit |
| `?` | Every explorer key | kit |

## Neovim: windows and splits
| Keys | Action | Note |
|---|---|---|
| `Space w v` / `Space w s` | Split right / below (Space w = Vim's Ctrl+W) | kit |
| `Ctrl+H/J/K/L` | Move to the window left / down / up / right | kit |
| `Space w q` / `Space w o` | Close this window / close all others | kit |
| `Space w =` | Make windows the same size | kit |
| `Ctrl+Arrows` | Resize the window | kit |
| `:vsp file` / `:sp file` | Open a file in a split |  |
| `Esc Esc` | Terminal panel: back to normal mode | kit |

## Neovim: code
| Keys | Action | Note |
|---|---|---|
| `Ctrl+Space` | Show suggestions | kit |
| `Tab` / `Enter` | Accept suggestion | kit |
| `Ctrl+N` / `Ctrl+P` | Next / previous suggestion |  |
| `Tab` / `Shift+Tab` | Next / previous snippet field | kit |
| `K` | Docs for the symbol under the cursor |  |
| `F12` / `gd` | Go to definition | kit |
| `Shift+F12` / `gr` | Find references | kit |
| `gi` | Go to implementation (replaces Vim's gi in code files) | kit |
| `F2` / `grn` | Rename symbol |  |
| `Alt+Enter` / `gra` | Quick fix / code action |  |
| `]d` / `[d` / `F8` | Next / previous problem |  |
| `Space e` | Show the problem on this line | kit |
| `Space o` | Outline of the file | kit |
| `Space u h` | Toggle inlay hints | kit |
| `z=` | Spelling suggestions (spell is on in Markdown) |  |
| `]s` / `[s` | Next / previous spelling mistake |  |

## Neovim: select (visual mode)
| Keys | Action | Note |
|---|---|---|
| `viw` / `vi{` / `vip` | Select word / block / paragraph |  |
| `gv` | Select the last selection again |  |
| `o` | Jump to the other end of the selection |  |
| `Ctrl+V`, move, `I` text `Esc` | Type the same text on many lines (multi-cursor) |  |
| `Ctrl+V`, move, `$A` text `Esc` | Append to the end of many lines |  |
| `U` / `u` | Selection to UPPER / lower case |  |
| `:sort` | Sort the selected lines |  |
| `Tab` / `Shift+Tab` | Indent / outdent the selection | kit |

## Neovim: folds, marks and macros
| Keys | Action | Note |
|---|---|---|
| `za` | Fold or unfold the block |  |
| `zM` / `zR` | Fold / unfold everything |  |
| `ma` / `'a` | Set mark a / jump back to it |  |
| `qa` ... `q` | Record a macro into a, stop recording |  |
| `@a` / `@@` / `10@a` | Play macro a / repeat it / play it 10 times |  |
| `:reg` | Show copied text in every register |  |

## Neovim: git and help
| Keys | Action | Note |
|---|---|---|
| `]h` / `[h` | Next / previous changed block | kit |
| `Space g p` / `Space g r` | Preview / revert the change | kit |
| `Space g b` | Toggle who-changed-this-line | kit |
| `Space g s` | Changed files in the explorer | kit |
| `:Tutor` | 30-minute interactive Vim lesson, built in |  |
| `:help word` | Manual for a key or command (`:help ciw`) |  |
| `Space f h` | Search the manual | kit |
| `:Lazy` / `:Mason` | Plugins / language servers |  |
| `:checkhealth` | Diagnose the setup |  |
