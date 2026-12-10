import { describe, expect, it } from 'vitest'
import { COURSES, itemsOf } from './courses'
import { LINUX } from './linuxStages'
import { VIM } from './vimStages'
import { DESKTOP_LESSONS, NVIM_LESSONS } from './lessons'

describe('courses', () => {
  it('every stage is in exactly one place, and progress ids never repeat', () => {
    const mods = COURSES.flatMap((c) => c.modules)
    expect(mods.filter((m) => m.kind === 'shell').map((m) => m.kind === 'shell' && m.stage)).toEqual(LINUX.map((_, i) => i))
    expect(mods.filter((m) => m.kind === 'vim').map((m) => m.kind === 'vim' && m.stage)).toEqual(VIM.map((_, i) => i))
    const all = mods.flatMap(itemsOf)
    expect(new Set(all).size).toBe(all.length)
  })
  it('linux module N is still stage N, so old links keep working', () => {
    expect(COURSES[0].modules.every((m, i) => m.kind === 'shell' && m.stage === i)).toBe(true)
  })
  it('every quiz question has four distinct options and one right answer', () => {
    for (const l of [...Object.values(NVIM_LESSONS), ...DESKTOP_LESSONS]) {
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(3)
      for (const q of l.quiz) {
        expect(q.options.length, q.q).toBe(4)
        expect(new Set(q.options).size, q.q).toBe(4)
        expect(q.answer, q.q).toBeGreaterThanOrEqual(0)
      }
      expect(new Set(l.quiz.map((q) => q.q)).size, l.id).toBe(l.quiz.length)
    }
  })
  it('the right answer is not always in the same place', () => {
    const at = Object.values(NVIM_LESSONS).flatMap((l) => l.quiz.map((q) => q.answer))
    expect(new Set(at).size).toBeGreaterThan(2)
  })
})

describe('drill', () => {
  it('never offers a second right answer as a wrong option', async () => {
    const { drill } = await import('./quiz')
    const t = { title: 'x', intro: '', head: ['Keys', 'Action'], rows: [['a', 'next'], ['b', 'next'], ['c', 'back'], ['d', 'up'], ['e', 'down'], ['f', 'left']] }
    for (const q of drill('s', [t], 5)) {
      const right = t.rows.filter((r) => `Keys for: ${r[1]}` === q.q).map((r) => r[0])
      expect(q.options.filter((o) => right.includes(o))).toEqual([q.options[q.answer]])
    }
  })
})
