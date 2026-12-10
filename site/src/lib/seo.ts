/** Indexable pages. Plain data: vite.config.ts imports it to write one index.html per page, the sitemap and robots.txt. */
export const SITE_URL = 'https://learn.aiyu.co.in/'
export const SITE_NAME = 'tty-desktop'

export type Meta = { path: string; title: string; description: string }

export const ROUTES: Meta[] = [
  {
    path: '',
    title: 'tty-desktop: a keyboard-driven Linux desktop in one repo',
    description:
      'A keyboard-driven Linux desktop in one repo: a terminal-style GNOME shell, zsh, Neovim with VS Code keys, and free courses to learn Linux and Vim by playing.',
  },
  {
    path: 'learn',
    title: 'Learn Linux, Neovim and the desktop by playing | tty-desktop',
    description:
      'Free interactive courses: practise shell commands in a safe pretend terminal, solve Vim puzzles in the browser, and learn the desktop keys. Earn XP as you go.',
  },
  {
    path: 'learn/linux',
    title: 'Learn the Linux command line: interactive shell course | tty-desktop',
    description:
      'Learn the Linux shell from pwd to pipes, archives and processes, typing real commands into a pretend terminal in your browser. Nothing you type can hurt your computer.',
  },
  {
    path: 'learn/neovim',
    title: 'Learn Vim and Neovim: lessons and in-browser puzzles | tty-desktop',
    description:
      'Learn Vim motions and a VS Code-style Neovim setup: short lessons with quizzes and Vim puzzles you solve in the page, from hjkl to macros and Git.',
  },
  {
    path: 'learn/desktop',
    title: 'Learn the keyboard-driven GNOME desktop | tty-desktop',
    description:
      "Learn the tty GNOME desktop's keyboard shortcuts for windows, workspaces, launcher and clipboard, with a short quiz after each lesson.",
  },
  {
    path: 'keys',
    title: 'Every keyboard shortcut: GNOME desktop and Neovim | tty-desktop',
    description:
      'Every keyboard shortcut of the tty GNOME desktop and the Neovim kit on one searchable page: windows, workspaces, files, editing, LSP and Git.',
  },
]

/** absolute URL with a trailing slash, the form GitHub Pages serves without a redirect */
export const urlOf = (path: string) => SITE_URL + (path ? path + '/' : '')

/** the closest indexable page for a route, e.g. learn/linux/3 -> learn/linux */
export function metaOf(parts: string[]): Meta {
  for (let n = parts.length; n > 0; n--) {
    const m = ROUTES.find((r) => r.path === parts.slice(0, n).join('/'))
    if (m) return m
  }
  return ROUTES[0]
}
