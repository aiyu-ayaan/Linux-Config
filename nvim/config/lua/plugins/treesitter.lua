-- Syntax colours, indent and folds from treesitter (main branch: needs the tree-sitter CLI)
return {
  "nvim-treesitter/nvim-treesitter",
  branch = "main",
  lazy = false,
  build = ":TSUpdate",
  config = function()
    -- install.sh installs parsers headless; doing it here too would race on tree-sitter's lock
    if #vim.api.nvim_list_uis() > 0 then require("nvim-treesitter").install(require("config.parsers")) end
    vim.api.nvim_create_autocmd("FileType", {
      callback = function(ev)
        if pcall(vim.treesitter.start, ev.buf) then
          vim.bo[ev.buf].indentexpr = "v:lua.require'nvim-treesitter'.indentexpr()"
          vim.wo.foldmethod = "expr"
          vim.wo.foldexpr = "v:lua.vim.treesitter.foldexpr()"
        end
      end,
    })
  end,
}
