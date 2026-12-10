# Neovim shortcuts

VS Code keys on top of normal Vim editing. `Space` is the leader: press it and wait to see every
`Space` menu (which-key). `Space f k` searches all key bindings.

Learning Vim itself (moving, editing, find and replace, macros): the **Neovim** sections of
[../shortcut.md](../shortcut.md), also on screen with `Super+/`. `:Tutor` is a built-in 30-minute lesson.

GNOME Terminal keeps some keys for itself (`Ctrl+Shift+F/C/V/T/W`, `Ctrl+PageUp/Down`, `Alt+1..9`, `F11`)
and sends `Ctrl+Shift+P` as `Ctrl+P`. Those VS Code actions have a `Space` version below.

## File and search
| Keys | Action | VS Code |
|---|---|---|
| `Ctrl+S` | Save (formats first) | same |
| `Space W` | Save a root-owned file (pkexec dialog, no sudo) | — |
| `Ctrl+P` / `Space f f` | Go to file | same |
| `F1` / `Space p` | Command palette | `F1` / `Ctrl+Shift+P` |
| `Ctrl+F` | Find in this file | same |
| `Space f g` | Search in all files | `Ctrl+Shift+F` |
| `Space f w` | Search the word under the cursor | — |
| `Space f r` | Recent files | `Ctrl+R` |
| `Space f b` | Open tabs | — |
| `Space f s` / `Space f S` | Symbols in file / workspace | `Ctrl+Shift+O` / `Ctrl+T` |
| `Ctrl+Q` | Quit (asks about unsaved files) | — |

## Layout
| Keys | Action | VS Code |
|---|---|---|
| `Ctrl+B` | Toggle explorer (right side) | same |
| `Space b` | Show the current file in the explorer | — |
| `Ctrl+\` / ``Ctrl+` `` | Toggle terminal panel | ``Ctrl+` `` |
| `Space t f` | Floating terminal | — |
| `Esc Esc` | Terminal: back to normal mode | — |
| `Space x x` / `Space x b` | Problems: workspace / this file | `Ctrl+Shift+M` |
| `Space x t` | TODO list | — |
| `Space o` | Outline (symbols) | outline view |
| `Space \|` / `Space -` | Split right / down | `Ctrl+\` |
| `Ctrl+H/J/K/L` | Focus window left / down / up / right (works in the terminal too) | — |
| `Ctrl+Arrows` | Resize window | — |
| `Space w` | Window commands (`Space w q` close, `Space w o` only this one) | — |

In the explorer: `a` new file (end with `/` for a folder), `r` rename, `d` delete, `c` copy, `m` move,
`y` / `x` / `p` copy / cut / paste, `H` hidden files, `?` all explorer keys.

## Tabs
| Keys | Action | VS Code |
|---|---|---|
| `Shift+L` / `Shift+H` | Next / previous tab | `Ctrl+Tab` |
| `Space 1..9` | Go to tab 1..9 | `Ctrl+1..9` |
| `Alt+L` / `Alt+H` | Move tab right / left | — |
| `Ctrl+W` | Close tab | same |

## Editing
| Keys | Action | VS Code |
|---|---|---|
| `Ctrl+/` | Toggle comment | same |
| `Alt+Up` / `Alt+Down` | Move line(s) | same |
| `Shift+Alt+Up` / `Shift+Alt+Down` | Copy line up / down | same |
| `Ctrl+A` | Select all | same |
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo | same |
| `Ctrl+C` / `Ctrl+X` (selection), `Ctrl+V` (insert mode) | Copy / cut / paste, system clipboard | same |
| `Tab` / `Shift+Tab` (selection) | Indent / outdent | same |
| `Shift+Alt+F` / `Space l f` | Format document | `Shift+Alt+F` |
| `Space u f` | Toggle format on save | — |
| `Alt+Z` | Run the current file in the terminal panel | code-runner |

Files save themselves 1 s after you stop typing (no format); `Ctrl+S` saves and formats.

## Code (language servers)
| Keys | Action | VS Code |
|---|---|---|
| `Tab` / `Enter` | Accept suggestion | same |
| `Ctrl+Space` | Open suggestions / docs | same |
| `Ctrl+K` (insert mode) | Signature help | `Ctrl+Shift+Space` |
| `F12` / `gd` | Go to definition | `F12` |
| `Shift+F12` / `gr` | Find references | same |
| `gi` | Go to implementation | `Ctrl+F12` |
| `K` | Hover docs | mouse hover |
| `F2` / `Space l r` | Rename symbol | `F2` |
| `Alt+Enter` / `Space .` | Quick fix / code action (auto-correction) | `Ctrl+.` |
| `F8` / `]d` / `[d` | Next / previous problem | `F8` |
| `Space e` | Show the problem on this line | — |
| `Space u h` | Toggle inlay hints | — |
| `Space u s` | Toggle spell check (on in Markdown, text, commits) | — |
| `z=` | Spelling suggestions for the word under the cursor | quick fix |

## Git
| Keys | Action |
|---|---|
| `Space g g` | Lazygit (floating; needs `lazygit` installed) |
| `Space g s` | Changed files in the explorer |
| `]h` / `[h` | Next / previous change |
| `Space g p` / `Space g r` | Preview / revert change |
| `Space g b` | Toggle line blame |
| `Space g c` | Commits |

## Commands
| Command | Action |
|---|---|
| `:SudoWrite` | Save as root through pkexec |
| `:Mason` | Language servers and formatters |
| `:Lazy` | Plugins |
| `:ConformInfo` | Formatter for this file |
| `:checkhealth` | Diagnose the setup |
