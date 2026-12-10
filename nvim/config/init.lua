-- Neovim set up like the VS Code config: explorer on the right, tabs, bottom terminal,
-- Catppuccin Mocha, LSP completion, format on save, auto-save. Keys: ../shortcuts.md
vim.g.mapleader = " "
vim.g.maplocalleader = " "

require("config.options")
require("config.keymaps")
require("config.autocmds")

-- Plugin manager (lazy.nvim), cloned on first start
local lazypath = vim.fn.stdpath("data") .. "/lazy/lazy.nvim"
if not vim.uv.fs_stat(lazypath) then
  vim.fn.system({ "git", "clone", "--filter=blob:none", "--branch=stable",
    "https://github.com/folke/lazy.nvim.git", lazypath })
end
vim.opt.rtp:prepend(lazypath)

require("lazy").setup("plugins", {
  install = { colorscheme = { "catppuccin" } },
  checker = { enabled = false },
  rocks = { enabled = false }, -- no plugin here needs luarocks
  change_detection = { notify = false },
  ui = { border = "rounded" },
})
