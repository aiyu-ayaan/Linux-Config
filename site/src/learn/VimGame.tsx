import { useRef, useState } from 'react'
import { href } from '../lib/route'
import { Vim } from './vim'
import { VIM, starsFor } from './vimStages'
import { ids } from './badges'
import { useStageRun } from './useStageRun'
import { itemsOf, type Nav } from './courses'
import StageClear from './StageClear'

const MODE_LABEL = { normal: 'NORMAL', insert: 'INSERT', visual: 'VISUAL', vline: 'V-LINE', cmd: 'COMMAND', search: 'SEARCH' }
const NAMED = new Set(['Escape', 'Enter', 'Backspace', 'Tab'])

/** Browser key event to engine key, or null to let the browser have it. */
function translate(e: React.KeyboardEvent, mode: string): string | null {
  if (e.metaKey || e.altKey) return null
  if (e.ctrlKey) {
    const k = e.key.toLowerCase()
    if (k === '[') return 'Escape'
    return 'rdu'.includes(k) && k.length === 1 ? 'C-' + k : null
  }
  const arrows: Record<string, string> = { ArrowLeft: 'h', ArrowDown: 'j', ArrowUp: 'k', ArrowRight: 'l' }
  if (arrows[e.key]) return mode === 'normal' || mode === 'visual' || mode === 'vline' ? arrows[e.key] : null
  if (NAMED.has(e.key) || e.key.length === 1) return e.key
  return null // Shift, Control, CapsLock and the rest: not keystrokes
}

export default function VimGame({ stage, nav }: { stage: number; nav: Nav }) {
  const st = VIM[stage]
  const { progress, award, cleared, closeCleared, toast } = useStageRun(itemsOf({ kind: 'vim', stage }))
  const [idx, setIdx] = useState(() => {
    const open = st.challenges.findIndex((_, i) => !progress.done[ids.vim(stage, i)])
    return open < 0 ? 0 : open
  })
  const ch = st.challenges[idx]
  const fresh = () => new Vim(ch.start, ...(ch.at ?? [0, 0]))
  const vim = useRef(fresh())
  const [, render] = useState(0)
  const [won, setWon] = useState<number | null>(null)
  const [tip, setTip] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const v = vim.current

  function load(i: number) {
    const c = st.challenges[i]
    vim.current = new Vim(c.start, ...(c.at ?? [0, 0]))
    setIdx(i)
    setWon(null)
    setTip(false)
    render((n) => n + 1)
    box.current?.focus()
  }

  function key(e: React.KeyboardEvent) {
    if (won !== null) {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (idx + 1 < st.challenges.length) load(idx + 1)
      }
      return
    }
    const k = translate(e, v.mode)
    if (!k) return
    e.preventDefault()
    v.key(k)
    if (v.text === ch.target && v.mode === 'normal') {
      const stars = starsFor(v.keys, ch.par)
      setWon(stars)
      award(ids.vim(stage, idx), stars)
    }
    render((n) => n + 1)
  }

  const sel = v.selection
  const inSel = (r: number, c: number) => {
    if (!sel) return false
    const [r1, c1, r2, c2] = sel
    if (r < r1 || r > r2) return false
    if (r === r1 && c < c1) return false
    if (r === r2 && c > c2) return false
    return true
  }
  const targetLines = ch.target.split('\n')
  const best = progress.done[ids.vim(stage, idx)] ?? 0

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
            {st.keys.map(([k, d]) => (
              <tr key={k}>
                <th><code>{k}</code></th>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="tasks">
          {st.challenges.map((c, i) => {
            const stars = progress.done[ids.vim(stage, i)] ?? 0
            return (
              <li key={i} className={i === idx ? 'now' : ''} aria-current={i === idx ? 'step' : undefined}>
                <button type="button" onClick={() => load(i)}>{c.title}</button>
                {stars > 0 && <span className="stars" aria-label={`${stars} stars`}>{'★'.repeat(stars)}</span>}
              </li>
            )
          })}
        </ol>
      </aside>

      <section className="vimgame">
        <header className="vg-head">
          <h2>{ch.title}</h2>
          <span>
            par <b>{ch.par}</b>
            {best > 0 && <> best {'★'.repeat(best)}</>}
          </span>
        </header>

        <div
          ref={box}
          className={`vg-edit mode-${v.mode}`}
          tabIndex={0}
          data-captures-keys
          onKeyDown={key}
          autoFocus
          role="textbox"
          aria-multiline="true"
          aria-label={`Vim editor, ${MODE_LABEL[v.mode]} mode. Click or focus it, then type Vim keys.`}
        >
          {v.lines.map((line, r) => (
            <div key={r} className="vg-line">
              <span className="vg-ln">{r + 1}</span>
              <span className="vg-text">
                {[...(line + ' ')].map((c, cI) => {
                  const cur = r === v.row && cI === v.col
                  const cls = (cur ? 'cur ' : '') + (inSel(r, cI) ? 'sel' : '')
                  return cls ? (
                    <span key={cI} className={cls}>{c}</span>
                  ) : (
                    c
                  )
                })}
              </span>
            </div>
          ))}
          <p className="vg-touch">This game needs a keyboard.</p>
        </div>

        <div className="vg-status">
          <span className={`vg-mode m-${v.mode}`}>{MODE_LABEL[v.mode]}</span>
          <span className="vg-cmd">
            {v.mode === 'cmd' ? ':' + v.cmdline : v.mode === 'search' ? '/' + v.cmdline : v.msg || v.pendingKeys || (v.recordingMacro ? 'recording @' + v.recordingMacro : '')}
          </span>
          <span className={'vg-keys' + (v.keys > ch.par ? ' over' : '')}>
            {v.keys} / {ch.par} keys
          </span>
        </div>

        <div className="vg-target">
          <h3>Make it look like this</h3>
          <pre>
            {targetLines.map((l, i) => (
              <div key={i} className={v.lines[i] === l ? 'match' : 'diff'}>
                {l || ' '}
              </div>
            ))}
            {v.lines.length > targetLines.length && <div className="diff extra">{`${v.lines.length - targetLines.length} line(s) too many`}</div>}
          </pre>
        </div>

        <div className="vg-actions">
          {won !== null ? (
            <p className="vg-won" role="status">
              <span className="stars">{'★'.repeat(won)}{'☆'.repeat(3 - won)}</span> {v.keys} keys, par {ch.par}.{' '}
              {won < 3 && 'Under par gets three stars. '}
              {idx + 1 < st.challenges.length ? 'Enter for the next one.' : ''}
            </p>
          ) : (
            tip && <p className="hint">{ch.tip}</p>
          )}
          <button type="button" className="btn ghost" onClick={() => load(idx)}>
            Start over
          </button>
          {!tip && won === null && (
            <button type="button" className="btn ghost" onClick={() => (setTip(true), box.current?.focus())}>
              Tip
            </button>
          )}
          {won !== null && idx + 1 < st.challenges.length && (
            <button type="button" className="btn" onClick={() => load(idx + 1)}>
              Next challenge
            </button>
          )}
        </div>
        {toast && <div key={toast.n} className="toast">{toast.text}</div>}
      </section>

      {cleared && (
        <StageClear title={st.title} {...cleared} next={nav.next} back={nav.back} onClose={closeCleared} />
      )}
    </div>
  )
}
