-- VS Code keys that reach Neovim through GNOME Terminal. Keys the terminal keeps
-- (Ctrl+Shift+F/C/V/T/W, Ctrl+PageUp/Down, Alt+1..9, F11) get Space-leader versions instead.
local map = vim.keymap.set

-- File
map({ "n", "i", "v" }, "<C-s>", "<Cmd>write<CR><Esc>", { desc = "Save (formats)" })
map("n", "<leader>W", "<Cmd>SudoWrite<CR>", { desc = "Save as root (pkexec)" })
map("n", "<C-q>", "<Cmd>qa<CR>", { desc = "Quit" })

-- Edit
map("n", "<C-a>", "ggVG", { desc = "Select all" })
map({ "n", "i" }, "<C-z>", "<Cmd>undo<CR>", { desc = "Undo" })
map({ "n", "i" }, "<C-y>", "<Cmd>redo<CR>", { desc = "Redo" })
map("v", "<C-c>", '"+y', { desc = "Copy" })
map("v", "<C-x>", '"+d', { desc = "Cut" })
map("i", "<C-v>", "<C-r>+", { desc = "Paste" })
map("n", "<A-Down>", "<Cmd>m .+1<CR>==", { desc = "Move line down" })
map("n", "<A-Up>", "<Cmd>m .-2<CR>==", { desc = "Move line up" })
map("i", "<A-Down>", "<Esc><Cmd>m .+1<CR>==gi", { desc = "Move line down" })
map("i", "<A-Up>", "<Esc><Cmd>m .-2<CR>==gi", { desc = "Move line up" })
map("v", "<A-Down>", ":m '>+1<CR>gv=gv", { desc = "Move lines down", silent = true })
map("v", "<A-Up>", ":m '<-2<CR>gv=gv", { desc = "Move lines up", silent = true })
map("n", "<S-A-Down>", "<Cmd>t.<CR>", { desc = "Copy line down" })
map("n", "<S-A-Up>", "<Cmd>t.-1<CR>", { desc = "Copy line up" })
-- Ctrl+/ arrives as Ctrl+_ in most terminals
for _, k in ipairs({ "<C-/>", "<C-_>" }) do
  map("n", k, "gcc", { remap = true, desc = "Toggle comment" })
  map("v", k, "gc", { remap = true, desc = "Toggle comment" })
  map("i", k, "<Esc>gcca", { remap = true, desc = "Toggle comment" })
end
map("v", "<Tab>", ">gv", { desc = "Indent" })
map("v", "<S-Tab>", "<gv", { desc = "Outdent" })
map("n", "<Esc>", "<Cmd>nohlsearch<CR>")

-- Tabs (buffers)
map("n", "<C-w>", "<Cmd>lua Snacks.bufdelete()<CR>", { desc = "Close tab" })
map("n", "<S-l>", "<Cmd>BufferLineCycleNext<CR>", { desc = "Next tab" })
map("n", "<S-h>", "<Cmd>BufferLineCyclePrev<CR>", { desc = "Previous tab" })
map("n", "<A-l>", "<Cmd>BufferLineMoveNext<CR>", { desc = "Move tab right" })
map("n", "<A-h>", "<Cmd>BufferLineMovePrev<CR>", { desc = "Move tab left" })
for i = 1, 9 do
  map("n", "<leader>" .. i, "<Cmd>BufferLineGoToBuffer " .. i .. "<CR>", { desc = "Tab " .. i })
end

-- Windows (Ctrl+W closes a tab, so window commands live under Space w)
-- noremap: the builtin window prefix, not the Ctrl+W close-tab mapping above
map("n", "<leader>w", "<C-w>", { desc = "Window" })
map("n", "<leader>|", "<Cmd>vsplit<CR>", { desc = "Split right" })
map("n", "<leader>-", "<Cmd>split<CR>", { desc = "Split down" })
map({ "n", "t" }, "<C-h>", "<Cmd>wincmd h<CR>", { desc = "Window left" })
map({ "n", "t" }, "<C-j>", "<Cmd>wincmd j<CR>", { desc = "Window down" })
map({ "n", "t" }, "<C-k>", "<Cmd>wincmd k<CR>", { desc = "Window up" })
map({ "n", "t" }, "<C-l>", "<Cmd>wincmd l<CR>", { desc = "Window right" })
map("n", "<C-Up>", "<Cmd>resize +2<CR>", { desc = "Taller" })
map("n", "<C-Down>", "<Cmd>resize -2<CR>", { desc = "Shorter" })
map("n", "<C-Left>", "<Cmd>vertical resize -2<CR>", { desc = "Narrower" })
map("n", "<C-Right>", "<Cmd>vertical resize +2<CR>", { desc = "Wider" })
map("t", "<Esc><Esc>", "<C-\\><C-n>", { desc = "Terminal: normal mode" })

-- Diagnostics
map("n", "]d", function() vim.diagnostic.jump({ count = 1, float = true }) end, { desc = "Next problem" })
map("n", "[d", function() vim.diagnostic.jump({ count = -1, float = true }) end, { desc = "Previous problem" })
map("n", "<F8>", function() vim.diagnostic.jump({ count = 1, float = true }) end, { desc = "Next problem" })
map("n", "<leader>e", vim.diagnostic.open_float, { desc = "Show problem" })
map("n", "<leader>us", "<Cmd>setlocal spell!<CR>", { desc = "Toggle spell check" })
