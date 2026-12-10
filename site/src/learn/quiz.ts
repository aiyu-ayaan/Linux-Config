import type { MdTable } from '../lib/mdTables'

/** one multiple-choice question; text may hold `code` */
export type Question = { q: string; options: string[]; answer: number; why?: string }

/** seeded generator, so a quiz asks the same questions in the same order on every visit */
function rng(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 2 ** 32
  }
  // the first draws from similar seeds are alike; skip them so short shuffles spread evenly
  for (let i = 0; i < 4; i++) next()
  return next
}

function shuffle<T>(a: T[], r: () => number): T[] {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** a hand-written question: the right option first; it is moved to a slot picked from the question text */
export function mcq(q: string, [right, ...wrong]: string[], why?: string): Question {
  const at = [...q].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % (wrong.length + 1)
  const options = [...wrong]
  options.splice(at, 0, right)
  return { q, options, answer: at, why }
}

/**
 * Questions made from shortcut tables: the action is the question, its keys the answer,
 * and keys from other rows of `pool` the wrong options.
 */
export function drill(seed: string, tables: MdTable[], n: number, pool: MdTable[] = tables): Question[] {
  const r = rng(seed)
  const poolRows = pool.flatMap((t) => t.rows)
  const seen = new Set<string>()
  // one question per action: some actions have two rows (Super+PgUp and Ctrl+Alt+Left), which would make both right
  const rows = tables.flatMap((t) => t.rows).filter(([k, a]) => !seen.has(k) && !seen.has(a) && seen.add(k).add(a))
  return shuffle(rows, r)
    .slice(0, n)
    .map(([keys, action]) => {
      const others = [...new Set(poolRows.filter(([k, a]) => k !== keys && a !== action).map(([k]) => k))]
      const options = shuffle([keys, ...shuffle(others, r).slice(0, 3)], r)
      return { q: `Keys for: ${action}`, options, answer: options.indexOf(keys) }
    })
}
