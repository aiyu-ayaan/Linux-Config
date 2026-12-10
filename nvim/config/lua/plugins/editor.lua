-- Search, terminal panel, code runner, brackets
return {
  {
    "nvim-telescope/telescope.nvim",
    cmd = "Telescope",
    dependencies = {
      "nvim-lua/plenary.nvim",
      { "nvim-telescope/telescope-fzf-native.nvim", build = "make" },
    },
    keys = {
      { "<C-p>", "<Cmd>Telescope find_files<CR>", desc = "Go to file" },
      { "<F1>", "<Cmd>Telescope commands<CR>", desc = "Command palette" },
      { "<leader>p", "<Cmd>Telescope commands<CR>", desc = "Command palette" },
      { "<C-f>", "<Cmd>Telescope current_buffer_fuzzy_find<CR>", desc = "Find in file" },
      { "<leader>ff", "<Cmd>Telescope find_files<CR>", desc = "Files" },
      { "<leader>fg", "<Cmd>Telescope live_grep<CR>", desc = "Search in files" },
      { "<leader>fw", "<Cmd>Telescope grep_string<CR>", desc = "Search word under cursor" },
      { "<leader>fr", "<Cmd>Telescope oldfiles<CR>", desc = "Recent files" },
      { "<leader>fb", "<Cmd>Telescope buffers<CR>", desc = "Open tabs" },
      { "<leader>fs", "<Cmd>Telescope lsp_document_symbols<CR>", desc = "Symbols in file" },
      { "<leader>fS", "<Cmd>Telescope lsp_dynamic_workspace_symbols<CR>", desc = "Symbols in workspace" },
      { "<leader>fk", "<Cmd>Telescope keymaps<CR>", desc = "Keyboard shortcuts" },
      { "<leader>fh", "<Cmd>Telescope help_tags<CR>", desc = "Help" },
      { "<leader>gc", "<Cmd>Telescope git_commits<CR>", desc = "Commits" },
    },
    opts = {
      defaults = {
        prompt_prefix = "\u{f002}  ",
        selection_caret = "\u{f054} ",
        sorting_strategy = "ascending",
        layout_config = { prompt_position = "top" },
        file_ignore_patterns = { "^.git/", "node_modules/", "%.gradle/", "build/", "dist/", "%.venv/" },
      },
      pickers = { find_files = { hidden = true } },
    },
    config = function(_, opts)
      require("telescope").setup(opts)
      require("telescope").load_extension("fzf")
    end,
  },
  {
    -- Panel terminal: Ctrl+` (or Ctrl+\ where the terminal does not send Ctrl+`)
    "akinsho/toggleterm.nvim",
    version = "*",
    keys = {
      { "<C-\\>", desc = "Toggle terminal" },
      { "<C-`>", "<Cmd>ToggleTerm<CR>", mode = { "n", "i", "t" }, desc = "Toggle terminal" },
      { "<leader>tf", "<Cmd>ToggleTerm direction=float<CR>", desc = "Floating terminal" },
      {
        "<leader>gg",
        function()
          if vim.fn.executable("lazygit") == 0 then return vim.notify("lazygit is not installed", vim.log.levels.WARN) end
          require("toggleterm.terminal").Terminal:new({ cmd = "lazygit", direction = "float" }):toggle()
        end,
        desc = "Lazygit",
      },
      {
        -- code-runner on Alt+Z (keybindings.json)
        "<A-z>",
        function()
          vim.cmd("silent! write")
          local f = vim.fn.shellescape(vim.fn.expand("%:p"))
          local dir = vim.fn.shellescape(vim.fn.expand("%:p:h"))
          local stem = vim.fn.shellescape(vim.fn.expand("%:p:r"))
          local root = function(m) return vim.fs.root(0, m) end
          local cmds = {
            python = "python3 " .. f,
            go = root("go.mod") and "cd " .. dir .. " && go run ." or "go run " .. f,
            rust = root("Cargo.toml") and "cd " .. dir .. " && cargo run" or "rustc " .. f .. " -o " .. stem .. " && " .. stem,
            java = root({ "pom.xml" }) and "cd " .. root("pom.xml") .. " && mvn -q compile exec:java"
              or root({ "gradlew" }) and "cd " .. root("gradlew") .. " && ./gradlew run" or "java " .. f,
            kotlin = root({ "gradlew" }) and "cd " .. root("gradlew") .. " && ./gradlew run" or "kotlinc " .. f .. " -include-runtime -d /tmp/k.jar && java -jar /tmp/k.jar",
            javascript = "node " .. f,
            typescript = "npx --yes tsx " .. f,
            sh = "bash " .. f,
            lua = "nvim -l " .. f,
            c = "gcc " .. f .. " -o " .. stem .. " && " .. stem,
            cpp = "g++ " .. f .. " -o " .. stem .. " && " .. stem,
          }
          local cmd = cmds[vim.bo.filetype]
          if not cmd then return vim.notify("no runner for " .. vim.bo.filetype, vim.log.levels.WARN) end
          require("toggleterm").exec(cmd, 1)
        end,
        mode = { "n", "i" },
        desc = "Run file",
      },
    },
    opts = { open_mapping = [[<C-\>]], direction = "horizontal", size = 15, shade_terminals = false, persist_size = true },
  },
  { "windwp/nvim-autopairs", event = "InsertEnter", opts = { check_ts = true } },
  { "windwp/nvim-ts-autotag", event = { "BufReadPre", "BufNewFile" }, opts = {} },
}
