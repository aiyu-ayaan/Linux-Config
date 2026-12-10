import { useEffect, useRef, useState } from 'react'
import { href } from '../lib/route'
import { COMMANDS, Shell, type Dir } from './shell'
import { LINUX } from './linuxStages'
import { ids } from './badges'
import { useStageRun } from './useStageRun'
import { itemsOf, type Nav } from './courses'
import StageClear from './StageClear'

type Line = { kind: 'in'; where: string; text: string } | { kind: 'out'; text: string; ok: boolean } | { kind: 'note'; text: string }

export default function ShellGame({ stage, nav }: { stage: number; nav: Nav }) {
  const st = LINUX[stage]
  const { progress, award, cleared, closeCleared, toast } = useStageRun(itemsOf({ kind: 'shell', stage }))
  // start on the first task not yet solved in an earlier visit
  const [task, setTask] = useState(() => {
    const open = st.tasks.findIndex((_, i) => !progress.done[ids.linux(stage, i)])
    return open < 0 ? 0 : open
  })
  // replaying the earlier answers puts the file system in the state the current task expects
  const [shell] = useState(() => {
    const s = new Shell()
    for (let i = 0; i < task; i++) st.tasks[i].answer.forEach((c) => s.run(c))
    s.history = []
    return s
  })
  const sh = { current: shell }
  const [help, setHelp] = useState<0 | 1 | 2>(0) // 0 none, 1 hint, 2 answer
  const [lines, setLines] = useState<Line[]>([{ kind: 'note', text: `${st.title}. Type a command and press Enter. help lists them all.` }])
  const [input, setInput] = useState('')
  const [hist, setHist] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const done = task >= st.tasks.length

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [lines])

  function submit() {
    const cmd = input
    setInput('')
    setHist(-1)
    const where = sh.current.where
    const r = sh.current.run(cmd)
    if (r.out === '\u000c') return setLines([])
    const next: Line[] = [...lines, { kind: 'in', where, text: cmd }]
    if (r.out) next.push({ kind: 'out', text: r.out, ok: r.ok })
    if (!done && cmd.trim() && st.tasks[task].check(sh.current)) {
      const stars = help === 0 ? 3 : help === 1 ? 2 : 1
      award(ids.linux(stage, task), stars)
      next.push({ kind: 'note', text: `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  ${st.tasks[task].ask}` })
      setTask(task + 1)
      setHelp(0)
    }
    setLines(next)
  }

  function complete() {
    // Tab completion: commands for the first word, names in the folder (or the typed path) after it
    const words = input.split(' ')
    const last = words[words.length - 1]
    const slash = last.lastIndexOf('/')
    const base = slash >= 0 ? last.slice(0, slash + 1) : ''
    const stem = last.slice(slash + 1)
    let pool: string[]
    if (words.length === 1) pool = COMMANDS
    else {
      const d = sh.current.get(base || '.')
      pool = d?.kind === 'dir' ? Object.entries((d as Dir).items).map(([k, v]) => k + (v.kind === 'dir' ? '/' : '')) : []
    }
    const hits = pool.filter((p) => p.startsWith(stem) && (stem.startsWith('.') || !p.startsWith('.')))
    if (hits.length === 1) {
      words[words.length - 1] = base + hits[0] + (hits[0].endsWith('/') ? '' : ' ')
      setInput(words.join(' '))
    } else if (hits.length > 1) {
      setLines([...lines, { kind: 'in', where: sh.current.where, text: input }, { kind: 'out', text: hits.join('  '), ok: true }])
    }
  }

  function key(e: React.KeyboardEvent<HTMLInputElement>) {
    const h = sh.current.history
    if (e.key === 'Enter') submit()
    else if (e.key === 'Tab') complete()
    else if (e.key === 'ArrowUp' && h.length) {
      const i = hist < 0 ? h.length - 1 : Math.max(0, hist - 1)
      setHist(i)
      setInput(h[i])
    } else if (e.key === 'ArrowDown' && hist >= 0) {
      const i = hist + 1
      setHist(i >= h.length ? -1 : i)
      setInput(i >= h.length ? '' : h[i])
    } else if (e.key === 'l' && e.ctrlKey) setLines([])
    else return
    e.preventDefault()
  }

  return (
    <div className="play">
      <aside className="lesson">
        <p className="crumb">
          <a href={href('learn')}>learn</a> / <a href={nav.back}>{nav.course}</a> / {nav.n + 1}
        </p>
        <h1>{st.title}</h1>
        <p>{st.intro}</p>
        <table className="keys">
          <tbody>
            {st.keys.map(([k, v]) => (
              <tr key={k}>
                <th><code>{k}</code></th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="tasks">
          {st.tasks.map((t, i) => {
            const stars = progress.done[ids.linux(stage, i)] ?? 0
            return (
              <li key={i} className={i === task ? 'now' : i < task ? 'past' : ''} aria-current={i === task ? 'step' : undefined}>
                <span>{t.ask}</span>
                {stars > 0 && <span className="stars" aria-label={`${stars} stars`}>{'★'.repeat(stars)}</span>}
              </li>
            )
          })}
        </ol>
        {!done ? (
          <div className="help">
            {help >= 1 && <p className="hint">{st.tasks[task].hint}</p>}
            {help >= 2 && (
              <p className="hint">
                <code>{st.tasks[task].answer.join('  then  ')}</code>
              </p>
            )}
            {help < 2 && (
              <button type="button" className="btn ghost" onClick={() => (setHelp((h) => (h + 1) as 1 | 2), inputRef.current?.focus())}>
                {help === 0 ? 'Hint (2 stars max)' : 'Show the answer (1 star)'}
              </button>
            )}
          </div>
        ) : (
          <p className="ok">
            Every task in this stage is done. {nav.next && <a href={nav.next}>Next module</a>}
          </p>
        )}
      </aside>

      <section className="shell" onClick={() => inputRef.current?.focus()} aria-label="Practice terminal">
        <div className="shell-out" role="log" aria-live="polite">
          {lines.map((l, i) =>
            l.kind === 'in' ? (
              <div key={i}>
                <span className="p-dir"> {l.where} </span> <span className="p-arrow">❯</span> {l.text}
              </div>
            ) : l.kind === 'out' ? (
              <pre key={i} className={l.ok ? '' : 'bad'}>{l.text}</pre>
            ) : (
              <div key={i} className="note">{l.text}</div>
            ),
          )}
          <div ref={endRef} />
        </div>
        <label className="shell-in">
          <span className="p-dir"> {sh.current.where} </span> <span className="p-arrow">❯</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={key}
            autoFocus
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label="Command"
          />
        </label>
        {toast && <div key={toast.n} className="toast">{toast.text}</div>}
      </section>

      {cleared && (
        <StageClear
          title={st.title}
          {...cleared}
          next={nav.next} back={nav.back}
          onClose={closeCleared}
        />
      )}
    </div>
  )
}
