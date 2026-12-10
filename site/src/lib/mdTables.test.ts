import { expect, it } from 'vitest'
import { mdTables } from './mdTables'
import shortcuts from '../../../nvim/shortcuts.md?raw'
import readme from '../../../nvim/README.md?raw'

it('reads headings, intros and escaped pipes', () => {
  const t = mdTables('# x\n## Keys\nSome text.\n| Keys | Action |\n|---|---|\n| `Space \\|` | Split |\n')
  expect(t).toEqual([{ title: 'Keys', intro: 'Some text.', head: ['Keys', 'Action'], rows: [['`Space |`', 'Split']] }])
})

it('finds every table in the kit docs', () => {
  const s = mdTables(shortcuts)
  expect(s.map((x) => x.title)).toEqual(['File and search', 'Layout', 'Tabs', 'Editing', 'Code (language servers)', 'Git', 'Commands'])
  expect(s.every((x) => x.rows.every((r) => r.length === x.head.length))).toBe(true)
  expect(mdTables(readme).find((x) => x.title === 'Languages')?.rows.length).toBeGreaterThan(5)
})
