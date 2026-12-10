-- Editor options mirrored from ~/.config/Code/User/settings.json
local o = vim.opt

-- netrw off: neo-tree is the file explorer
vim.g.loaded_netrw = 1
vim.g.loaded_netrwPlugin = 1

o.termguicolors = true            -- 24-bit colour
o.number = true
o.relativenumber = false
o.cursorline = true               -- editor.renderLineHighlight: line
o.signcolumn = "yes"
o.mouse = "a"
o.clipboard = "unnamedplus"       -- system clipboard (xclip / wl-copy)
o.expandtab = true
o.shiftwidth = 4
o.tabstop = 4
o.smartindent = true
o.wrap = false
o.scrolloff = 8
o.sidescrolloff = 8
o.splitright = true
o.splitbelow = true
o.ignorecase = true
o.smartcase = true
o.undofile = true                 -- undo survives restarts
o.swapfile = false
o.updatetime = 250
o.timeoutlen = 400
o.showmode = false                -- mode shown in the statusline
o.laststatus = 3                  -- one statusline, like VS Code's status bar
o.cmdheight = 1
o.pumheight = 12
o.completeopt = { "menu", "menuone", "noselect" }
o.fillchars = { eob = " ", fold = " ", foldopen = "▾", foldclose = "▸", foldsep = " " }
o.foldlevel = 99                  -- folds open by default
o.foldlevelstart = 99
o.foldcolumn = "0"
o.spelllang = { "en_us" }
o.confirm = true                  -- ask instead of failing on unsaved buffers
o.winborder = "rounded"
o.list = false                    -- editor.renderWhitespace: none
o.smoothscroll = true

vim.diagnostic.config({
  virtual_text = { spacing = 2, prefix = "●" },
  severity_sort = true,
  float = { border = "rounded", source = true },
  signs = {
    text = {
      [vim.diagnostic.severity.ERROR] = "\u{f057} ",
      [vim.diagnostic.severity.WARN] = "\u{f071} ",
      [vim.diagnostic.severity.INFO] = "\u{f05a} ",
      [vim.diagnostic.severity.HINT] = "󰌵 ",
    },
  },
})
