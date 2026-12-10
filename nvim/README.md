# Neovim kit

Neovim laid out like the VS Code setup in `~/.config/Code/User/settings.json`: explorer on the right,
tabs on top, terminal panel at the bottom, one status bar, Catppuccin Mocha with a transparent
background (the GNOME Terminal profile's 12 % transparency shows through), sticky scroll, bracket
colours, active indent guide, inlay hints, format on save and auto-save. Keys: [shortcuts.md](shortcuts.md).

The explorer opens on start. `nvim some/folder` opens that folder as the workspace.

    bash nvim/install.sh              # install or update; safe to re-run
    bash nvim/install.sh --uninstall  # remove Neovim and the config link

The installer:

- downloads the latest Neovim release into `~/.local/opt/nvim` (apt ships 0.9, too old) and links
  `~/.local/bin/nvim`;
- asks for missing system packages (git, curl, unzip, make, gcc, ripgrep, fd-find, xclip) through
  **pkexec**, so a polkit dialog appears instead of a sudo prompt. Nothing else needs root;
- adds the `tree-sitter` CLI to `~/.local/bin`;
- links `~/.config/nvim` to `nvim/config/` (an earlier config is renamed `nvim.bak-<date>`);
- installs plugins at the versions in `config/lazy-lock.json`, the language servers and formatters
  (Mason) and the treesitter parsers.

## Languages

| Language | Server | Formatter on save |
|---|---|---|
| Java | jdtls (Eclipse milestone build, not Mason) | jdtls |
| Python | pyright | ruff |
| Rust | rust-analyzer | rustfmt (through rust-analyzer) |
| Go | gopls | gofmt (through gopls) |
| React, JS, TS | ts_ls, eslint, emmet, html, cssls, jsonls | prettier |
| Kotlin, Android | kotlin-language-server, lemminx (XML) | kotlin-language-server |
| Lua (this config) | lua_ls | lua_ls |

Completion is blink.cmp with snippets. Auto-correction: language-server quick fixes (`Alt+Enter`),
format on save, and spell check in Markdown, text and commit messages (`z=` for suggestions).
Kotlin and Android projects need their own `gradlew`; the server reads the Gradle build.

## Layout

    config/
      init.lua                 leader key, lazy.nvim bootstrap
      lua/config/options.lua   editor options (mirrors settings.json)
      lua/config/keymaps.lua   VS Code keys
      lua/config/autocmds.lua  auto-save, spell, :SudoWrite (pkexec)
      lua/config/parsers.lua   treesitter parsers
      lua/plugins/ui.lua       theme, tabs, status bar, explorer, git signs, guides
      lua/plugins/editor.lua   search, terminal panel, Alt+Z runner, auto-pairs
      lua/plugins/lsp.lua      completion, language servers, formatters
      lua/plugins/treesitter.lua

The terminal font must be a Nerd Font for icons (GNOME Terminal uses FiraCode Nerd Font here).

Not included: GitHub Copilot, the debugger and the minimap.
