import type { Progress } from '../lib/progress'
import { LINUX } from './linuxStages'
import { VIM } from './vimStages'
import { COURSES, courseStars, ids, itemsOf, starsOf } from './courses'

export { ids }

/** stars earned and possible in a shell or Vim stage */
export const stageStars = (p: Progress, track: 'linux' | 'vim', s: number) =>
  starsOf(p, itemsOf({ kind: track === 'linux' ? 'shell' : 'vim', stage: s }))

type Badge = { id: string; name: string; what: string; has: (p: Progress) => boolean }

const cleared = (track: 'linux' | 'vim', s: number) => (p: Progress) => stageStars(p, track, s).cleared
const all = (track: 'linux' | 'vim') => (p: Progress) => (track === 'linux' ? LINUX : VIM).every((_, s) => stageStars(p, track, s).cleared)

const finished = (id: string) => (p: Progress) => {
  const c = COURSES.find((c) => c.id === id)!
  return courseStars(p, c).done === c.modules.length
}

export const BADGES: Badge[] = [
  { id: 'hello', name: 'hello, world', what: 'Solve your first task', has: (p) => Object.keys(p.done).length > 0 },
  { id: 'cd', name: 'cd ~', what: 'Clear Where am I', has: cleared('linux', 0) },
  { id: 'pipe', name: 'a | b', what: 'Clear Pipes', has: cleared('linux', 4) },
  { id: 'chmod', name: 'chmod +x', what: 'Clear Permissions', has: cleared('linux', 5) },
  { id: 'shell', name: 'shell native', what: 'Clear every Linux stage', has: all('linux') },
  { id: 'wq', name: ':wq', what: 'Clear Modes', has: cleared('vim', 0) },
  { id: 'ciw', name: 'ciw', what: 'Clear Text objects', has: cleared('vim', 4) },
  { id: 'dot', name: '.', what: 'Clear Copy, paste, repeat', has: cleared('vim', 5) },
  { id: 'macro', name: '@a', what: 'Clear every Vim stage', has: all('vim') },
  { id: 'tutor', name: ':Tutor', what: 'Finish the Neovim course', has: finished('neovim') },
  { id: 'tty', name: 'Super+/', what: 'Finish the Desktop course', has: finished('desktop') },
  {
    id: 'golf',
    name: 'under par',
    what: 'Three stars on every Vim challenge',
    has: (p) => VIM.every((st, s) => st.challenges.every((_, i) => p.done[ids.vim(s, i)] === 3)),
  },
  { id: 'streak', name: 'uptime 3d', what: 'Play three days in a row', has: (p) => p.streak.days >= 3 },
]

export const earned = (p: Progress) => BADGES.filter((b) => b.has(p)).map((b) => b.id)
