import { useState } from 'react'
import { href } from '../lib/route'
import { inline } from '../components/RefTable'
import { ids, type Nav } from './courses'
import type { Lesson } from './lessons'
import { useStageRun } from './useStageRun'
import StageClear from './StageClear'

/** Read the lesson, then answer its questions: 3 stars first try, 2 on the second, 1 after that. */
export default function LessonGame({ lesson, nav }: { lesson: Lesson; nav: Nav }) {
  const items = lesson.quiz.map((_, i) => ids.lesson(lesson, i))
  const { progress, award, cleared, closeCleared, toast } = useStageRun(items)
  const [q, setQ] = useState(() => Math.max(0, items.findIndex((id) => !progress.done[id])))
  const [wrong, setWrong] = useState<number[]>([])
  const [right, setRight] = useState(false)
  const Q = lesson.quiz[q]

  function pick(i: number) {
    if (right || wrong.includes(i)) return
    if (i !== Q.answer) return setWrong([...wrong, i])
    setRight(true)
    award(items[q], Math.max(1, 3 - wrong.length))
  }
  function next() {
    setQ((q + 1) % items.length)
    setWrong([])
    setRight(false)
  }
  // keys 1-4 pick, Enter moves on; the box takes the keyboard only while focused
  function key(e: React.KeyboardEvent) {
    const n = Number(e.key)
    if (n >= 1 && n <= Q.options.length) pick(n - 1)
    else if (e.key === 'Enter' && right) next()
    else return
    e.preventDefault()
  }

  return (
    <div className="page reading">
      <article className="tut-body">
        <p className="crumb">
          <a href={href('learn')}>learn</a> / <a href={nav.back}>{nav.course}</a> / {nav.n + 1}
        </p>
        <h1>{lesson.title}</h1>
        {lesson.body()}
      </article>

      <section className="quiz" aria-labelledby="quiz-h" tabIndex={0} data-captures-keys onKeyDown={key}>
        <header>
          <h2 id="quiz-h">Check yourself</h2>
          <ol className="quiz-dots" aria-label="Questions">
            {items.map((id, i) => (
              <li key={id}>
                <button type="button" className={i === q ? 'on' : ''} onClick={() => (setQ(i), setWrong([]), setRight(false))} aria-label={`Question ${i + 1}, ${progress.done[id] ?? 0} stars`}>
                  {progress.done[id] ? '★'.repeat(progress.done[id]) : i + 1}
                </button>
              </li>
            ))}
          </ol>
        </header>
        <p className="quiz-q">{inline(Q.q)}</p>
        <ul className="quiz-opts">
          {Q.options.map((o, i) => (
            <li key={o}>
              <button
                type="button"
                className={right && i === Q.answer ? 'right' : wrong.includes(i) ? 'wrong' : ''}
                aria-disabled={right || wrong.includes(i)}
                onClick={() => pick(i)}
              >
                <kbd>{i + 1}</kbd> {inline(o)}
              </button>
            </li>
          ))}
        </ul>
        <p className="quiz-foot" aria-live="polite">
          {right ? (
            <>
              {Q.why ?? (wrong.length ? 'Got it.' : 'Right first time.')}{' '}
              <button type="button" className="btn" onClick={next} autoFocus>
                {q + 1 < items.length ? 'Next question' : 'Back to question 1'}
              </button>{' '}
              {items.every((id) => progress.done[id]) && nav.next && (
                <a className="btn ghost" href={nav.next}>
                  Next module
                </a>
              )}
            </>
          ) : wrong.length ? (
            'Not that one. Look at the tables above, then try again.'
          ) : (
            <span className="dim">Click an answer or press its number.</span>
          )}
        </p>
        {toast && <div key={toast.n} className="toast">{toast.text}</div>}
      </section>

      {cleared && <StageClear title={lesson.title} {...cleared} next={nav.next} back={nav.back} onClose={closeCleared} />}
    </div>
  )
}
