import { Fragment, useState } from 'react'
import RefTable, { matches } from '../components/RefTable'
import type { MdTable } from '../lib/mdTables'
import { DESKTOP, KIT, VIMREF } from '../learn/lessons'

const GROUPS: [string, string, MdTable[]][] = [
  ['desktop', 'Desktop', DESKTOP],
  ['kit', 'Neovim kit', KIT],
  ['vim', 'Vim', VIMREF],
]

/** Every shortcut in the repo on one page, read from shortcut.md and nvim/shortcuts.md. */
export default function Keys() {
  const [filter, setFilter] = useState('')
  const f = filter.trim().toLowerCase()
  const hits = f ? GROUPS.flatMap((g) => g[2]).reduce((n, t) => n + t.rows.filter((r) => matches(r, f)).length, 0) : 0
  return (
    <div className="page keys">
      <header>
        <h1>Every key</h1>
        <p className="lede">
          The desktop, the Neovim kit and the Vim underneath it, from the same files the desktop's <kbd>Super+/</kbd> sheet and
          the courses read. Type to filter.
        </p>
        <label className="filter">
          <span>filter</span>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="rename, ciw, workspace" spellCheck={false} autoFocus />
          {f && <span className="dim">{hits} {hits === 1 ? 'match' : 'matches'}</span>}
        </label>
        <nav className="keys-toc" aria-label="Groups">
          {GROUPS.map(([id, name]) => (
            <a key={id} href={`#${id}`} onClick={(e) => (e.preventDefault(), document.getElementById(id)?.scrollIntoView())}>
              {name}
            </a>
          ))}
        </nav>
      </header>
      {GROUPS.map(([id, name, tables]) => (
        <section key={id} id={id}>
          <h2>{name}</h2>
          {tables.map((t) =>
            !f || t.rows.some((r) => matches(r, f)) ? (
              <Fragment key={t.title}>
                <h3>{t.title.replace(/^Neovim: /, '')}</h3>
                <RefTable t={t} filter={f} />
              </Fragment>
            ) : null,
          )}
        </section>
      ))}
      {f && !hits && <p className="dim">Nothing matches “{filter}”. Try a word from the action, like save or split.</p>}
    </div>
  )
}
