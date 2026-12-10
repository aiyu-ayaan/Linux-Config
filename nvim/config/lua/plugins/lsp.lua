-- Completion, language servers (Mason), quick fixes, format on save
-- jdtls (Java) comes from install.sh, not Mason, and is enabled below when on PATH
local servers = {
  "pyright",                -- Python
  "rust_analyzer",          -- Rust
  "gopls",                  -- Go
  "ts_ls", "eslint", "emmet_language_server", "html", "cssls", "jsonls", -- React / web
  "kotlin_language_server", -- Kotlin / Android
  "lemminx",                -- XML: AndroidManifest, layouts, pom.xml
  "lua_ls",                 -- this config
}
local tools = { "prettier", "ruff" }

return {
  {
    "saghen/blink.cmp",
    version = "1.*",
    event = { "InsertEnter", "CmdlineEnter" },
    dependencies = { "rafamadriz/friendly-snippets" },
    opts = {
      -- editor.suggestSelection: first; Tab or Enter accepts like VS Code
      keymap = {
        preset = "super-tab",
        ["<CR>"] = { "accept", "fallback" },
        ["<C-space>"] = { "show", "show_documentation", "hide_documentation" },
      },
      appearance = { nerd_font_variant = "mono" },
      completion = {
        list = { selection = { preselect = true, auto_insert = false } },
        documentation = { auto_show = true, auto_show_delay_ms = 200 },
        accept = { auto_brackets = { enabled = true } },
        menu = { draw = { treesitter = { "lsp" } } },
      },
      signature = { enabled = true },
      sources = { default = { "lsp", "path", "snippets", "buffer" } },
      fuzzy = { implementation = "prefer_rust_with_warning" },
    },
  },
  { "mason-org/mason.nvim", cmd = "Mason", opts = { ui = { border = "rounded" } } },
  {
    "neovim/nvim-lspconfig",
    event = { "BufReadPre", "BufNewFile" },
    dependencies = {
      "mason-org/mason.nvim",
      "saghen/blink.cmp",
      { "mason-org/mason-lspconfig.nvim", opts = { automatic_enable = servers } },
    },
    config = function()
      vim.lsp.config("*", { capabilities = require("blink.cmp").get_lsp_capabilities() })
      vim.lsp.config("lua_ls", {
        settings = { Lua = { diagnostics = { globals = { "vim", "Snacks" } }, workspace = { checkThirdParty = false } } },
      })
      if vim.fn.executable("jdtls") == 1 then
        -- jdtls runs on its own newer JRE; projects and Gradle build with the system JDK
        local jdk = vim.fn.fnamemodify(vim.fn.resolve(vim.fn.exepath("javac")), ":h:h")
        if jdk ~= "" then
          vim.lsp.config("jdtls", {
            settings = { java = {
              configuration = { runtimes = { { name = "JavaSE-" .. vim.fn.matchstr(jdk, [[\d\+]]), path = jdk, default = true } } },
              import = { gradle = { java = { home = jdk } } },
            } },
          })
        end
        vim.lsp.enable("jdtls")
      end
      vim.lsp.inlay_hint.enable(true) -- editor.inlayHints.enabled: on

      vim.api.nvim_create_autocmd("LspAttach", {
        callback = function(ev)
          local map = function(keys, fn, desc, mode)
            vim.keymap.set(mode or "n", keys, fn, { buffer = ev.buf, desc = desc })
          end
          local tb = function(name) return "<Cmd>Telescope " .. name .. "<CR>" end
          map("<F12>", vim.lsp.buf.definition, "Go to definition")
          map("gd", vim.lsp.buf.definition, "Go to definition")
          map("<S-F12>", tb("lsp_references"), "Find references")
          map("<F24>", tb("lsp_references"), "Find references") -- Shift+F12 in some terminals
          map("gr", tb("lsp_references"), "Find references")
          map("gi", tb("lsp_implementations"), "Go to implementation")
          map("<F2>", vim.lsp.buf.rename, "Rename symbol")
          map("<leader>lr", vim.lsp.buf.rename, "Rename symbol")
          -- Quick fix (Ctrl+. in VS Code); terminals rarely send Ctrl+., so Alt+Enter and Space . too
          for _, k in ipairs({ "<C-.>", "<A-CR>", "<leader>." }) do
            map(k, vim.lsp.buf.code_action, "Quick fix / code action", { "n", "v" })
          end
          map("<leader>la", vim.lsp.buf.code_action, "Code action", { "n", "v" })
          map("<C-k>", vim.lsp.buf.signature_help, "Signature help", "i")
          map("<leader>uh", function()
            vim.lsp.inlay_hint.enable(not vim.lsp.inlay_hint.is_enabled({ bufnr = ev.buf }), { bufnr = ev.buf })
          end, "Toggle inlay hints")
        end,
      })
    end,
  },
  {
    "WhoIsSethDaniel/mason-tool-installer.nvim",
    dependencies = { "mason-org/mason.nvim", "mason-org/mason-lspconfig.nvim" },
    cmd = { "MasonToolsInstall", "MasonToolsInstallSync", "MasonToolsUpdate" },
    event = "VeryLazy",
    opts = { ensure_installed = vim.list_extend(vim.deepcopy(servers), tools) },
  },
  {
    -- editor.formatOnSave; language servers format whatever has no formatter listed here
    "stevearc/conform.nvim",
    event = "BufWritePre",
    cmd = "ConformInfo",
    keys = {
      { "<S-A-f>", function() require("conform").format({ lsp_format = "fallback" }) end, mode = { "n", "v" }, desc = "Format document" },
      { "<leader>lf", function() require("conform").format({ lsp_format = "fallback" }) end, mode = { "n", "v" }, desc = "Format document" },
      { "<leader>uf", function() vim.g.no_format = not vim.g.no_format; vim.notify("format on save: " .. (vim.g.no_format and "off" or "on")) end, desc = "Toggle format on save" },
    },
    opts = {
      formatters_by_ft = {
        python = { "ruff_organize_imports", "ruff_format" },
        javascript = { "prettier" }, javascriptreact = { "prettier" },
        typescript = { "prettier" }, typescriptreact = { "prettier" },
        css = { "prettier" }, html = { "prettier" }, json = { "prettier" }, jsonc = { "prettier" },
      },
      format_on_save = function()
        if vim.g.no_format then return end
        return { timeout_ms = 3000, lsp_format = "fallback" }
      end,
    },
  },
}
