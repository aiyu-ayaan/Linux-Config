import { useEffect, useRef } from 'react'
import { BADGES } from './badges'

type Props = {
  title: string
  got: number
  max: number
  xp: number
  newBadges: string[]
  levelUp: string | null
  next: string | null
  back: string
  onClose: () => void
}

/** The one celebration on the site: shown when the last item of a stage is solved. */
export default function StageClear({ title, got, max, xp, newBadges, levelUp, next, back, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // no close() on cleanup: StrictMode's re-run would fire onClose and dismiss it at once
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog ref={ref} className="clear" onClose={onClose} aria-labelledby="clear-h">
      <p className="clear-k">cleared</p>
      <h2 id="clear-h">{title}</h2>
      <p className="clear-stars" aria-label={`${got} of ${max} stars`}>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={i < got ? 'on' : ''} style={{ animationDelay: `${120 + i * 60}ms` }}>
            ★
          </span>
        ))}
      </p>
      <dl className="clear-stats">
        <div>
          <dt>xp</dt>
          <dd>+{xp}</dd>
        </div>
        {levelUp && (
          <div>
            <dt>level</dt>
            <dd>{levelUp}</dd>
          </div>
        )}
      </dl>
      {newBadges.length > 0 && (
        <ul className="clear-badges">
          {newBadges.map((id) => {
            const b = BADGES.find((x) => x.id === id)!
            return (
              <li key={id}>
                <b>{b.name}</b> {b.what}
              </li>
            )
          })}
        </ul>
      )}
      <div className="clear-actions">
        {next && (
          <a className="btn" href={next} onClick={onClose} autoFocus>
            Next
          </a>
        )}
        <a className={next ? 'btn ghost' : 'btn'} href={back} onClick={onClose}>
          Back to the course
        </a>
      </div>
    </dialog>
  )
}
