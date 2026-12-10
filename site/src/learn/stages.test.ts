import { describe, expect, it } from 'vitest'
import { Shell } from './shell'
import { Vim } from './vim'
import { LINUX } from './linuxStages'
import { VIM, keysOf, starsFor } from './vimStages'

describe('every Vim challenge is solvable at par', () => {
  for (const st of VIM)
    for (const c of st.challenges)
      it(`${st.id}: ${c.title}`, () => {
        expect(c.start).not.toBe(c.target)
        const v = new Vim(c.start, ...(c.at ?? [0, 0]))
        for (const k of keysOf(c.solution)) v.key(k)
        expect(v.text).toBe(c.target)
        expect(v.mode).toBe('normal')
        expect(v.keys).toBeLessThanOrEqual(c.par)
      })
})

describe('every Linux task is unsolved before its answer and solved after', () => {
  for (const st of LINUX)
    it(st.id + ': ' + st.title, () => {
      const sh = new Shell()
      for (const t of st.tasks) {
        expect(t.check(sh), `already solved: ${t.ask}`).toBe(false)
        for (const c of t.answer) sh.run(c)
        expect(t.check(sh), `not solved: ${t.ask}`).toBe(true)
      }
    })
})

it('stars', () => {
  expect(starsFor(3, 3)).toBe(3)
  expect(starsFor(5, 4)).toBe(2)
  expect(starsFor(20, 4)).toBe(1)
})
