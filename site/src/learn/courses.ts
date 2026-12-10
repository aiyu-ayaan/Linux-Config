import type { Progress } from '../lib/progress'
import { LINUX } from './linuxStages'
import { VIM } from './vimStages'
import { DESKTOP_LESSONS, NVIM_LESSONS as L, type Lesson } from './lessons'

/** progress keys; unchanged since the first release, so earlier stars still count */
export const ids = {
  linux: (stage: number, task: number) => `${LINUX[stage].id}.${task}`,
  vim: (stage: number, ch: number) => `${VIM[stage].id}.${ch}`,
  lesson: (l: Lesson, q: number) => `${l.id}.${q}`,
}

export type Module = { kind: 'shell'; stage: number } | { kind: 'vim'; stage: number } | { kind: 'lesson'; lesson: Lesson }
export type Course = { id: 'linux' | 'neovim' | 'desktop'; title: string; blurb: string; modules: Module[] }

const shell = (stage: number): Module => ({ kind: 'shell', stage })
const vim = (stage: number): Module => ({ kind: 'vim', stage })
const read = (lesson: Lesson): Module => ({ kind: 'lesson', lesson })

export const COURSES: Course[] = [
  {
    id: 'linux',
    title: 'Linux',
    blurb: 'The shell, from pwd to pipes, archives and processes. The file system is pretend, so nothing you type can hurt this computer.',
    modules: LINUX.map((_, i) => shell(i)),
  },
  {
    id: 'neovim',
    title: 'Neovim',
    blurb: 'The Neovim kit and the Vim underneath it. Lessons on the kit, with puzzles in a small Vim that runs in this page in between.',
    modules: [
      read(L.install), read(L.layout), read(L.modes),
      vim(0), vim(1), vim(2), vim(3),
      read(L.vscode), vim(4), vim(5),
      read(L.files), vim(6), vim(7),
      read(L.code), vim(8), vim(9),
      read(L.git), vim(10),
    ],
  },
  {
    id: 'desktop',
    title: 'Desktop',
    blurb: "The tty desktop's keys, from the same sheet Super+/ shows. Learn them here and the mouse stays in the drawer.",
    modules: DESKTOP_LESSONS.map(read),
  },
]

export const courseById = (id: string | undefined) => COURSES.find((c) => c.id === id)

export function itemsOf(m: Module): string[] {
  if (m.kind === 'shell') return LINUX[m.stage].tasks.map((_, i) => ids.linux(m.stage, i))
  if (m.kind === 'vim') return VIM[m.stage].challenges.map((_, i) => ids.vim(m.stage, i))
  return m.lesson.quiz.map((_, i) => ids.lesson(m.lesson, i))
}

export const titleOf = (m: Module) => (m.kind === 'shell' ? LINUX[m.stage].title : m.kind === 'vim' ? VIM[m.stage].title : m.lesson.title)

/** what you do in a module, shown next to its title */
export const kindOf = (m: Module) => (m.kind === 'shell' ? 'shell' : m.kind === 'vim' ? 'vim' : 'read + quiz')

export function starsOf(p: Progress, items: string[]) {
  return { got: items.reduce((a, id) => a + (p.done[id] ?? 0), 0), max: items.length * 3, cleared: items.every((id) => p.done[id]) }
}

/** open when the module before it is cleared, or when it was already started */
export function moduleOpen(p: Progress, c: Course, i: number) {
  return i === 0 || starsOf(p, itemsOf(c.modules[i - 1])).cleared || starsOf(p, itemsOf(c.modules[i])).got > 0
}

export function courseStars(p: Progress, c: Course) {
  const per = c.modules.map((m) => starsOf(p, itemsOf(m)))
  const next = per.findIndex((s) => !s.cleared)
  return { got: per.reduce((a, s) => a + s.got, 0), max: per.reduce((a, s) => a + s.max, 0), done: per.filter((s) => s.cleared).length, per, next }
}

/** where a module sits: for the crumb, "Next" and "Back to the course" */
export type Nav = { back: string; course: string; n: number; next: string | null }
