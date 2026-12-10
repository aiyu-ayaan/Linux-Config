#!/usr/bin/env bash
# Neovim kit: latest Neovim release into ~/.local, config linked from this repo, plugins,
# language servers and parsers installed headless.
# No root, except missing system packages, which are asked for through pkexec (polkit dialog).
# Safe to re-run. Undo: bash nvim/install.sh --uninstall
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
opt=~/.local/opt/nvim
bin=~/.local/bin
mkdir -p "$bin"
export PATH="$bin:$PATH"

if [ "${1:-}" = "--uninstall" ]; then
  [ -L ~/.config/nvim ] && rm ~/.config/nvim
  [ -L "$bin/nvim" ] && rm "$bin/nvim"
  [ -f "$bin/jdtls" ] && rm "$bin/jdtls"
  rm -rf "$opt" ~/.local/opt/jdtls ~/.local/opt/jdtls-jre
  echo "removed Neovim and the config link; plugins stay in ~/.local/share/nvim (delete it to purge)"
  exit 0
fi

case $(uname -m) in
  x86_64) arch=x86_64; ts_arch=x64 ;;
  aarch64 | arm64) arch=arm64; ts_arch=arm64 ;;
  *) echo "unsupported CPU: $(uname -m)" >&2; exit 1 ;;
esac

latest() { curl -fsSL "https://api.github.com/repos/$1/releases/latest" | python3 -c 'import json,sys;print(json.load(sys.stdin)["tag_name"])'; }

# System packages: root through pkexec, only for what is missing
need=()
for pair in git:git curl:curl unzip:unzip make:make gcc:gcc rg:ripgrep; do
  command -v "${pair%%:*}" >/dev/null || need+=("${pair#*:}")
done
command -v fd >/dev/null || command -v fdfind >/dev/null || need+=(fd-find)
command -v xclip >/dev/null || command -v wl-copy >/dev/null || need+=(xclip)
if [ ${#need[@]} -gt 0 ]; then
  echo "installing system packages: ${need[*]}"
  pkexec apt-get install -y "${need[@]}"
fi
# Ubuntu names fd "fdfind"
command -v fd >/dev/null || ln -sfn "$(command -v fdfind)" "$bin/fd"

# Neovim release (apt ships 0.9, too old for this config)
want=$(latest neovim/neovim || true)
have=$("$opt/bin/nvim" --version 2>/dev/null | head -1 | awk '{print $2}' || true)
if [ -n "$want" ] && [ "$have" != "$want" ]; then
  echo "Neovim ${have:-none} -> $want"
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "https://github.com/neovim/neovim/releases/download/$want/nvim-linux-$arch.tar.gz" | tar -xz -C "$tmp"
  rm -rf "$opt"
  mkdir -p "$(dirname "$opt")"
  mv "$tmp/nvim-linux-$arch" "$opt"
fi
[ -x "$opt/bin/nvim" ] || { echo "Neovim download failed" >&2; exit 1; }
ln -sfn "$opt/bin/nvim" "$bin/nvim"

# tree-sitter CLI: nvim-treesitter compiles parsers with it
if ! command -v tree-sitter >/dev/null; then
  tag=$(latest tree-sitter/tree-sitter)
  curl -fsSL "https://github.com/tree-sitter/tree-sitter/releases/download/$tag/tree-sitter-linux-$ts_arch.gz" | gunzip > "$bin/tree-sitter"
  chmod +x "$bin/tree-sitter"
fi

# jdtls (Java) from Eclipse milestone builds: Mason's registry can point at deleted snapshots
jdtls_dir=~/.local/opt/jdtls
v=$(curl -fsSL https://download.eclipse.org/jdtls/milestones/ | grep -oE 'milestones/[0-9]+\.[0-9]+\.[0-9]+' | sort -uV | tail -1 | cut -d/ -f2 || true)
if [ -n "$v" ] && [ "$(cat "$jdtls_dir/.version" 2>/dev/null)" != "$v" ]; then
  f=$(curl -fsSL "https://download.eclipse.org/jdtls/milestones/$v/latest.txt")
  rm -rf "$jdtls_dir"
  mkdir -p "$jdtls_dir"
  curl -fsSL "https://download.eclipse.org/jdtls/milestones/$v/$f" | tar -xz -C "$jdtls_dir"
  echo "$v" > "$jdtls_dir/.version"
fi
# jdtls needs a newer Java than the system one: a private Temurin JRE, used by jdtls only
jre=~/.local/opt/jdtls-jre
if [ ! -x "$jre/bin/java" ]; then
  mkdir -p "$jre"
  curl -fsSL "https://api.adoptium.net/v3/binary/latest/25/ga/linux/$ts_arch/jre/hotspot/normal/eclipse" | tar -xz -C "$jre" --strip-components=1
fi
if [ -x "$jdtls_dir/bin/jdtls" ]; then
  [ -L "$bin/jdtls" ] && rm "$bin/jdtls"
  # --java-executable, not JAVA_HOME: projects and Gradle keep the system JDK
  printf '#!/bin/sh\nexec %s --java-executable %s "$@"\n' "$jdtls_dir/bin/jdtls" "$jre/bin/java" > "$bin/jdtls"
  chmod +x "$bin/jdtls"
fi

# Config: link ~/.config/nvim to this repo, keeping any earlier config
if [ -e ~/.config/nvim ] && [ "$(readlink -f ~/.config/nvim)" != "$here/config" ]; then
  mv ~/.config/nvim ~/.config/nvim.bak-"$(date +%Y%m%d-%H%M%S)"
fi
ln -sfn "$here/config" ~/.config/nvim

# Plugins at the versions in lazy-lock.json, then language servers, formatters and parsers.
# Headless nvim exits 0 even after errors, so check v:errmsg.
headless() { nvim --headless "$@" "+if v:errmsg != '' | cquit 1 | endif" +qa || { echo "nvim step failed: $*" >&2; exit 1; }; }
if [ -f "$here/config/lazy-lock.json" ]; then headless "+Lazy! restore"; else headless "+Lazy! sync"; fi
headless "+MasonToolsInstallSync"
headless "+lua require('nvim-treesitter').install(require('config.parsers')):wait(900000)"
echo "done: run nvim (shortcuts: $here/shortcuts.md)"
