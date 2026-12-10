local au = vim.api.nvim_create_autocmd
local group = vim.api.nvim_create_augroup("kit", { clear = true })

-- Spell check (auto-correction suggestions with z=) in prose only
au("FileType", {
  group = group,
  pattern = { "markdown", "text", "gitcommit" },
  callback = function() vim.opt_local.spell = true; vim.opt_local.wrap = true end,
})

-- Flash the yanked text
au("TextYankPost", { group = group, callback = function() vim.hl.on_yank({ timeout = 150 }) end })

-- Reload files changed outside Neovim
au({ "FocusGained", "BufEnter" }, { group = group, command = "silent! checktime" })

-- files.autoSave: afterDelay (1 s). noautocmd skips format-on-save, so text does not reflow while typing.
local timer = vim.uv.new_timer()
au({ "InsertLeave", "TextChanged" }, {
  group = group,
  callback = function(ev)
    local buf = ev.buf
    if vim.bo[buf].buftype ~= "" or not vim.bo[buf].modifiable or vim.bo[buf].readonly
      or vim.api.nvim_buf_get_name(buf) == "" then
      return
    end
    timer:stop()
    timer:start(1000, 0, vim.schedule_wrap(function()
      if vim.api.nvim_buf_is_valid(buf) and vim.bo[buf].modified and vim.fn.mode() ~= "i" then
        vim.api.nvim_buf_call(buf, function() vim.cmd("silent! noautocmd update") end)
      end
    end))
  end,
})

-- Save a root-owned file through pkexec (polkit dialog, no sudo in the terminal)
vim.api.nvim_create_user_command("SudoWrite", function()
  local path = vim.fn.expand("%:p")
  if path == "" then return vim.notify("buffer has no file name", vim.log.levels.ERROR) end
  vim.cmd("silent write !pkexec /usr/bin/tee " .. vim.fn.shellescape(path) .. " >/dev/null")
  if vim.v.shell_error ~= 0 then
    return vim.notify("pkexec write failed or was cancelled", vim.log.levels.ERROR)
  end
  vim.cmd("edit!")
  vim.notify("saved as root: " .. path)
end, { desc = "Write the file as root through pkexec" })
