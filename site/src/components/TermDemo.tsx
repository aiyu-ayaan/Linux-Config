import { useEffect, useRef, useState } from 'react'

/** One line of a recorded session: a command typed at the prompt, or output (with an optional colour class). */
export type Line = { cmd: string; dir?: string } | { out: string; tone?: 'dim' | 'ok' | 'warn' | 'accent' }

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A terminal that shows a finished session. "Replay" types it again, so nothing moves until asked.
 */
export default function TermDemo({ lines, label }: { lines: Line[]; label: string }) {
  // shown = [line index, characters of that line's command typed]
  const [shown, setShown] = useState<[number, number]>([lines.length, 0])
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  function replay() {
    clearTimeout(timer.current)
    if (reduced()) return setShown([lines.length, 0])
    let i = 0
    let c = 0
    const step = () => {
      const l = lines[i]
      if (!l) return
      if ('cmd' in l && c < l.cmd.length) {
        c++
        timer.current = window.setTimeout(step, 28 + Math.random() * 50)
      } else {
        i++
        c = 0
        timer.current = window.setTimeout(step, 'cmd' in l ? 380 : 70)
      }
      setShown([i, c])
    }
    setShown([0, 0])
    timer.current = window.setTimeout(step, 250)
  }

  const [upto, typed] = shown
  return (
    <figure className="term">
      <figcaption>
        <span>{label}</span>
        <button type="button" onClick={replay}>
          replay
        </button>
      </figcaption>
      <pre aria-live="off">
        {lines.slice(0, upto + 1).map((l, i) => {
          if (i === upto && !('cmd' in l)) return null
          if ('cmd' in l) {
            const text = i < upto ? l.cmd : l.cmd.slice(0, typed)
            return (
              <div key={i}>
                <span className="p-dir"> {l.dir ?? '~/ai'} </span>
                <span className="p-git"> master </span> <span className="p-arrow">❯</span> {text}
                {i === upto && <span className="caret" />}
              </div>
            )
          }
          return (
            <div key={i} className={l.tone}>
              {l.out || ' '}
            </div>
          )
        })}
        {upto >= lines.length && (
          <div>
            <span className="p-dir"> ~/ai </span>
            <span className="p-git"> master </span> <span className="p-arrow">❯</span> <span className="caret" />
          </div>
        )}
      </pre>
    </figure>
  )
}
