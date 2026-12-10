import type { Progress } from '../lib/progress'
import { LINUX } from './linuxStages'
import { VIM } from './vimStages'

export const ids = {
  linux: (stage: number, task: number) => `${LINUX[stage].id}.${task}`,
  vim: (stage: number, ch: number) => `${VIM[stage].id}.${ch}`,
}

const itemsOf = (track: 'linux' | 'vim', s: number) =>
  track === 'linux' ? LINUX[s].tasks.map((_, i) => ids.linux(s, i)) : VIM[s].challenges.map((_, i) => ids.vim(s, i))

/** stars earned and possible in a stage */
export function stageStars(p: Progress, track: 'linux' | 'vim', s: number) {
  const items = itemsOf(track, s)
  return { got: items.reduce((a, id) => a + (p.done[id] ?? 0), 0), max: items.length * 3, cleared: items.every((id) => p.done[id]) }
}

export const unlocked = (p: Progress, track: 'linux' | 'vim', s: number) => s === 0 || stageStars(p, track, s - 1).cleared

type Badge = { id: string; name: string; what: string; has: (p: Progress) => boolean }

const cleared = (track: 'linux' | 'vim', s: number) => (p: Progress) => stageStars(p, track, s).cleared
const all = (track: 'linux' | 'vim') => (p: Progress) => (track === 'linux' ? LINUX : VIM).every((_, s) => stageStars(p, track, s).cleared)

export const BADGES: Badge[] = [
  { id: 'hello', name: 'hello, world', what: 'Solve your first task', has: (p) => Object.keys(p.done).length > 0 },
  { id: 'cd', name: 'cd ~', what: 'Clear Where am I', has: cleared('linux', 0) },
  { id: 'pipe', name: 'a | b', what: 'Clear Pipes', has: cleared('linux', 4) },
  { id: 'chmod', name: 'chmod +x', what: 'Clear Permissions', has: cleared('linux', 5) },
  { id: 'shell', name: 'shell native', what: 'Clear the whole Linux track', has: all('linux') },
  { id: 'wq', name: ':wq', what: 'Clear Modes', has: cleared('vim', 0) },
  { id: 'ciw', name: 'ciw', what: 'Clear Text objects', has: cleared('vim', 4) },
  { id: 'dot', name: '.', what: 'Clear Copy, paste, repeat', has: cleared('vim', 5) },
  { id: 'macro', name: '@a', what: 'Clear the whole Vim track', has: all('vim') },
  {
    id: 'golf',
    name: 'under par',
    what: 'Three stars on every Vim challenge',
    has: (p) => VIM.every((st, s) => st.challenges.every((_, i) => p.done[ids.vim(s, i)] === 3)),
  },
  { id: 'streak', name: 'uptime 3d', what: 'Play three days in a row', has: (p) => p.streak.days >= 3 },
]

export const earned = (p: Progress) => BADGES.filter((b) => b.has(p)).map((b) => b.id)
