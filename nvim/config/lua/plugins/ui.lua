-- Look and layout: Catppuccin Mocha, tabs, status bar, explorer on the right (workbench.sideBar.location)
return {
  {
    "catppuccin/nvim",
    name = "catppuccin",
    lazy = false,
    priority = 1000,
    opts = {
      flavour = "mocha",
      -- Same look as the GNOME Terminal profile (Mocha #1E1E2E, 12 % transparent): let it show through
      transparent_background = true,
      float = { transparent = true, solid = false },
      integrations = {
        blink_cmp = true, gitsigns = true, neotree = true, treesitter_context = true,
        which_key = true, mason = true, rainbow_delimiters = true, telescope = { enabled = true },
        indent_blankline = { enabled = true, scope_color = "lavender" },
        native_lsp = { enabled = true, inlay_hints = { background = true } },
      },
    },
    config = function(_, opts)
      require("catppuccin").setup(opts)
      vim.cmd.colorscheme("catppuccin")
    end,
  },
  { "nvim-tree/nvim-web-devicons", lazy = true },
  {
    "folke/snacks.nvim",
    lazy = false,
    priority = 1000,
    opts = {
      bufdelete = { enabled = true },
      notifier = { enabled = true },
      input = { enabled = true },
      quickfile = { enabled = true },
    },
  },
  {
    "nvim-lualine/lualine.nvim",
    event = "VeryLazy",
    opts = {
      options = {
        theme = "catppuccin-nvim",
        globalstatus = true,
        component_separators = "",
        section_separators = { left = "\u{e0b4}", right = "\u{e0b6}" },
        disabled_filetypes = { statusline = { "neo-tree" } },
      },
      sections = {
        lualine_a = { "mode" },
        lualine_b = { "branch", "diff" },
        lualine_c = { { "filename", path = 1 }, "diagnostics" },
        lualine_x = { "lsp_status", "encoding", "fileformat", "filetype" },
        lualine_y = { "progress" },
        lualine_z = { "location" },
      },
    },
  },
  {
    "akinsho/bufferline.nvim",
    version = "*",
    event = "VeryLazy",
    opts = function() return {
      highlights = require("catppuccin.special.bufferline").get_theme(),
      options = {
        close_command = function(n) Snacks.bufdelete(n) end,
        right_mouse_command = function(n) Snacks.bufdelete(n) end,
        diagnostics = "nvim_lsp",
        always_show_bufferline = true,
        show_buffer_close_icons = true,
        separator_style = "thin",
        offsets = { { filetype = "neo-tree", text = "EXPLORER", highlight = "Directory", text_align = "left" } },
      },
    } end,
  },
  {
    "nvim-neo-tree/neo-tree.nvim",
    branch = "v3.x",
    cmd = "Neotree",
    dependencies = { "nvim-lua/plenary.nvim", "MunifTanjim/nui.nvim", "nvim-tree/nvim-web-devicons" },
    keys = {
      { "<C-b>", "<Cmd>Neotree toggle<CR>", desc = "Toggle explorer" },
      { "<leader>b", "<Cmd>Neotree reveal<CR>", desc = "Reveal file in explorer" },
      { "<leader>gs", "<Cmd>Neotree git_status toggle<CR>", desc = "Git changes" },
    },
    init = function()
      -- Explorer open on start, like VS Code. `nvim dir` opens dir as the workspace.
      -- Skipped for commit messages, diffs and headless runs.
      vim.api.nvim_create_autocmd("VimEnter", {
        once = true,
        callback = function()
          if #vim.api.nvim_list_uis() == 0 or vim.bo.filetype == "gitcommit" or vim.o.diff then return end
          local arg = vim.fn.argv(0)
          if vim.fn.argc() == 1 and vim.fn.isdirectory(arg) == 1 then
            vim.cmd.cd(vim.fn.fnameescape(arg))
            local dirbuf = vim.api.nvim_get_current_buf()
            vim.cmd.enew()
            pcall(vim.api.nvim_buf_delete, dirbuf, { force = true })
          end
          vim.cmd("Neotree show")
        end,
      })
    end,
    opts = {
      close_if_last_window = true,
      window = { position = "right", width = 32 },
      filesystem = {
        follow_current_file = { enabled = true },
        use_libuv_file_watcher = true,
        hijack_netrw_behavior = "disabled", -- netrw is off (options.lua); the VimEnter hook above handles `nvim dir`
        filtered_items = {
          hide_dotfiles = false,
          hide_gitignored = false,
          hide_by_name = { ".git", ".classpath", ".project", ".settings", ".factorypath" },
        },
      },
      default_component_configs = {
        git_status = { symbols = { unstaged = "M", staged = "S", untracked = "U", added = "A", deleted = "D" } },
      },
    },
  },
  {
    "folke/which-key.nvim",
    event = "VeryLazy",
    opts = {
      preset = "modern",
      spec = {
        { "<leader>f", group = "find" },
        { "<leader>g", group = "git" },
        { "<leader>l", group = "code" },
        { "<leader>u", group = "toggle" },
        { "<leader>x", group = "problems" },
      },
    },
  },
  {
    "lewis6991/gitsigns.nvim",
    event = { "BufReadPre", "BufNewFile" },
    opts = {
      current_line_blame = false,
      on_attach = function(buf)
        local gs = require("gitsigns")
        local map = function(l, r, d) vim.keymap.set("n", l, r, { buffer = buf, desc = d }) end
        map("]h", function() gs.nav_hunk("next") end, "Next change")
        map("[h", function() gs.nav_hunk("prev") end, "Previous change")
        map("<leader>gp", gs.preview_hunk, "Preview change")
        map("<leader>gr", gs.reset_hunk, "Revert change")
        map("<leader>gb", gs.toggle_current_line_blame, "Toggle blame")
      end,
    },
  },
  {
    -- editor.guides.highlightActiveIndentation
    "lukas-reineke/indent-blankline.nvim",
    main = "ibl",
    event = { "BufReadPost", "BufNewFile" },
    opts = { indent = { char = "│" }, scope = { show_start = false, show_end = false } },
  },
  -- editor.bracketPairColorization
  { "HiPhish/rainbow-delimiters.nvim", event = { "BufReadPost", "BufNewFile" } },
  -- editor.stickyScroll
  { "nvim-treesitter/nvim-treesitter-context", event = { "BufReadPost", "BufNewFile" }, opts = { max_lines = 3 } },
  {
    -- Colour previews for #hex, rgb(), named colours
    "catgoose/nvim-colorizer.lua",
    event = { "BufReadPost", "BufNewFile" },
    opts = { user_default_options = { names = false, css = true, mode = "virtualtext", virtualtext_inline = "before" } },
  },
  {
    -- The todohighlight keywords from settings.json, plus the usual TODO / FIX / NOTE
    "folke/todo-comments.nvim",
    event = { "BufReadPost", "BufNewFile" },
    dependencies = { "nvim-lua/plenary.nvim" },
    opts = {
      keywords = {
        WORKING = { color = "#87CEFA" },
        DONE = { color = "#2ECC71" },
        DESCRIPTION = { color = "#FFD580" },
        ["END"] = { color = "#FF6347" },
        START = { color = "#FF4500" },
        REMOVEME = { color = "#FF0000" },
        CREAIYU = { color = "#FF6F61" },
      },
    },
  },
  {
    "folke/trouble.nvim",
    cmd = "Trouble",
    opts = {},
    keys = {
      { "<leader>xx", "<Cmd>Trouble diagnostics toggle<CR>", desc = "Problems (workspace)" },
      { "<leader>xb", "<Cmd>Trouble diagnostics toggle filter.buf=0<CR>", desc = "Problems (this file)" },
      { "<leader>xt", "<Cmd>Trouble todo toggle<CR>", desc = "TODO list" },
      { "<leader>o", "<Cmd>Trouble symbols toggle focus=false win.position=left<CR>", desc = "Outline" },
    },
  },
}
