# Website

The site at https://learn.aiyu.co.in/ (GitHub Pages, custom domain). React + TypeScript on Vite, no router or UI library.

Routes are real paths (`/learn/linux/`). The indexable pages, with their titles and descriptions, are listed once in `src/lib/seo.ts`. The `seo` plugin in `vite.config.ts` writes an `index.html` for each, plus `sitemap.xml`, `robots.txt` and a `404.html` that serves module pages such as `/learn/linux/3/`. Old `#/...` links redirect to the path form.

    npm install
    npm run dev       # http://localhost:5173
    npm test          # engine and stage tests (vitest)
    npm run build     # dist/, what the Pages workflow publishes

| Path | What it is |
|---|---|
| `src/pages/Home.tsx`, `src/data/kits.tsx` | The kit showcase and its demos (`src/components/`) |
| `src/pages/Learn.tsx` | Course hub, course pages and the module player. Courses and their module order are in `src/learn/courses.ts`; progress, XP and badges in `src/lib/progress.ts` and `src/learn/badges.ts` |
| `src/learn/lessons.tsx`, `src/learn/quiz.ts` | Read-and-quiz modules. Key quizzes are generated from the shortcut tables, so they follow the docs |
| `src/learn/shell.ts` | Pretend zsh over an in-memory file system, for the Linux track |
| `src/learn/vim.ts` | A small Vim (normal, insert, visual, search, `:` modes) for the Vim track |
| `src/learn/linuxStages.ts`, `src/learn/vimStages.ts` | Stage content. `stages.test.ts` replays every answer, so a broken stage fails the build |
| `src/pages/Keys.tsx` | Every key on one page, read from `../shortcut.md` and `../nvim/shortcuts.md` |
| `film/` | The intro film (HyperFrames). `npx hyperframes preview` in that folder to edit, then render and copy the MP4 to `public/intro.mp4` |

Keys work like the desktop: `1` `2` `3` switch pages (home, learn, keys), `?` shows the key sheet.
