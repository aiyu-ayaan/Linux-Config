# Website

The site at https://aiyu-ayaan.github.io/Linux-Config/. React + TypeScript on Vite, no router or UI library.

    npm install
    npm run dev       # http://localhost:5173
    npm test          # engine and stage tests (vitest)
    npm run build     # dist/, what the Pages workflow publishes

| Path | What it is |
|---|---|
| `src/pages/Home.tsx`, `src/data/kits.tsx` | The kit showcase and its demos (`src/components/`) |
| `src/pages/Learn.tsx` | The stage map; progress, XP and badges in `src/lib/progress.ts` and `src/learn/badges.ts` |
| `src/learn/shell.ts` | Pretend zsh over an in-memory file system, for the Linux track |
| `src/learn/vim.ts` | A small Vim (normal, insert, visual, search, `:` modes) for the Vim track |
| `src/learn/linuxStages.ts`, `src/learn/vimStages.ts` | Stage content. `stages.test.ts` replays every answer, so a broken stage fails the build |
| `src/pages/Nvim.tsx` | The Neovim tutorial; its key tables are read from `../nvim/*.md` and `../shortcut.md` |
| `film/` | The intro film (HyperFrames). `npx hyperframes preview` in that folder to edit, then render and copy the MP4 to `public/intro.mp4` |

Keys work like the desktop: `1` `2` `3` switch pages, `?` shows the key sheet.
