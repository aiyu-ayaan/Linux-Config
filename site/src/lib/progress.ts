import { useSyncExternalStore } from 'react'

/** Everything the Learn page remembers, kept in localStorage under one key. */
export type Progress = {
  xp: number
  /** challenge id -> best stars (1..3) */
  done: Record<string, number>
  /** last day played (YYYY-MM-DD, local) and the run of consecutive days */
  streak: { last: string; days: number }
}

const KEY = 'tty-learn-v1'
const EMPTY: Progress = { xp: 0, done: {}, streak: { last: '', days: 0 } }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

let state = load()
const subs = new Set<() => void>()

function save(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // private mode or full storage: progress lives for this tab only
  }
  subs.forEach((f) => f())
}

export const getProgress = () => state

export function useProgress(): Progress {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  )
}

const day = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Record a solved challenge. XP is paid only for stars above the previous best. Returns XP gained. */
export function solve(id: string, stars: number, xpPerStar: number): number {
  const before = state.done[id] ?? 0
  const gained = Math.max(0, stars - before) * xpPerStar
  const today = day(new Date())
  const yesterday = day(new Date(Date.now() - 864e5))
  const { last, days } = state.streak
  const streak = last === today ? state.streak : { last: today, days: last === yesterday ? days + 1 : 1 }
  save({
    xp: state.xp + gained,
    done: { ...state.done, [id]: Math.max(before, stars) },
    streak,
  })
  return gained
}

export function reset() {
  save(EMPTY)
}

export const RANKS = ['newcomer', 'user', 'power user', 'sysadmin', 'kernel hacker', 'greybeard'] as const

/** Level n needs 60 * n * (n - 1) XP: 0, 120, 360, 720, 1200, 1800 ... */
export function level(xp: number) {
  let n = 1
  while (60 * (n + 1) * n <= xp) n++
  const floor = 60 * n * (n - 1)
  const next = 60 * (n + 1) * n
  return { n, rank: RANKS[Math.min(n - 1, RANKS.length - 1)], into: xp - floor, span: next - floor }
}
