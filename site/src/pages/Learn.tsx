import { useEffect, useState } from 'react'
import { level, reset, useProgress, type Progress } from '../lib/progress'
import { BADGES, earned } from '../learn/badges'
import { COURSES, courseById, courseStars, kindOf, moduleOpen, starsOf, itemsOf, titleOf, type Course } from '../learn/courses'
import ShellGame from '../learn/ShellGame'
import VimGame from '../learn/VimGame'
import LessonGame from '../learn/LessonGame'
import { go, href } from '../lib/route'

/** routes from before the courses: learn/vim/N is now a module of the Neovim course */
function legacy(rest: string[]): string | null {
  if (rest[0] !== 'vim') return null
  const at = courseById('neovim')!.modules.findIndex((m) => m.kind === 'vim' && m.stage === Number(rest[1]))
  return `learn/neovim${at >= 0 ? '/' + at : ''}`
}

export default function Learn({ rest }: { rest: string[] }) {
  const p = useProgress()
  const to = legacy(rest)
  useEffect(() => {
    if (to) go(to, true)
  }, [to])
  if (to) return null

  const c = courseById(rest[0])
  if (!c) return <Hub />
  const i = Number(rest[1])
  if (rest[1] === undefined || !Number.isInteger(i) || !c.modules[i] || !moduleOpen(p, c, i)) return <CoursePage c={c} />

  const m = c.modules[i]
  const nav = { back: href(`learn/${c.id}`), course: c.title, n: i, next: i + 1 < c.modules.length ? href(`learn/${c.id}/${i + 1}`) : null }
  const key = `${c.id}/${i}`
  if (m.kind === 'shell') return <ShellGame key={key} stage={m.stage} nav={nav} />
  if (m.kind === 'vim') return <VimGame key={key} stage={m.stage} nav={nav} />
  return <LessonGame key={key} lesson={m.lesson} nav={nav} />
}

/** one cell per module: cleared, started, open or locked */
function Strip({ c, p }: { c: Course; p: Progress }) {
  return (
    <ol className="strip" aria-hidden>
      {c.modules.map((m, i) => {
        const s = starsOf(p, itemsOf(m))
        return <li key={i} className={s.cleared ? 'cleared' : s.got ? 'started' : moduleOpen(p, c, i) ? 'open' : ''} />
      })}
    </ol>
  )
}

function Hub() {
  const p = useProgress()
  const lv = level(p.xp)
  const have = earned(p)
  return (
    <div className="page learn">
      <section className="player" aria-label="Your progress">
        <div>
          <h1>Learn</h1>
          <p className="lede">
            Three courses, a few minutes per module. Some modules you play in a pretend shell or a small Vim, some you read
            and check with a quiz. Every module pays XP; clear one to open the next.
          </p>
        </div>
        <div className="card">
          <p className="rank">
            level {lv.n} <span>{lv.rank}</span>
          </p>
          <div className="xpbar" role="progressbar" aria-valuemin={0} aria-valuemax={lv.span} aria-valuenow={lv.into} aria-label="XP to the next level">
            <i style={{ width: `${(lv.into / lv.span) * 100}%` }} />
          </div>
          <p className="dim">
            {p.xp} xp, {lv.span - lv.into} to level {lv.n + 1}
            {p.streak.days > 0 && `, ${p.streak.days} day${p.streak.days > 1 ? 's' : ''} in a row`}
          </p>
        </div>
      </section>

      <ul className="courses">
        {COURSES.map((c) => {
          const s = courseStars(p, c)
          const next = s.next >= 0 ? c.modules[s.next] : null
          return (
            <li key={c.id}>
              <a className="course" href={href(`learn/${c.id}`)}>
                <h2>{c.title}</h2>
                <p>{c.blurb}</p>
                <Strip c={c} p={p} />
                <p className="course-foot">
                  <span>
                    {s.done} of {c.modules.length} modules, ★ {s.got}/{s.max}
                  </span>
                  <span className="go">{next ? `${s.done ? 'continue' : 'start'}: ${titleOf(next)}` : 'all clear'}</span>
                </p>
              </a>
            </li>
          )
        })}
      </ul>

      <section className="badges" aria-labelledby="badges-h">
        <h2 id="badges-h">
          Badges <span className="dim">{have.length} of {BADGES.length}</span>
        </h2>
        <ul>
          {BADGES.map((b) => (
            <li key={b.id} className={have.includes(b.id) ? 'got' : ''}>
              <code>{b.name}</code>
              <span>{b.what}</span>
            </li>
          ))}
        </ul>
      </section>

      <Reset />
    </div>
  )
}

function CoursePage({ c }: { c: Course }) {
  const p = useProgress()
  const s = courseStars(p, c)
  return (
    <div className="page learn">
      <p className="crumb">
        <a href={href('learn')}>learn</a> / {c.title}
      </p>
      <h1>{c.title}</h1>
      <p className="lede">{c.blurb}</p>
      <Strip c={c} p={p} />
      <p className="dim">
        {s.done} of {c.modules.length} modules cleared, ★ {s.got}/{s.max}
      </p>
      <ol className="mods">
        {c.modules.map((m, i) => {
          const st = s.per[i]
          const open = moduleOpen(p, c, i)
          const body = (
            <>
              <span className="n">{i + 1}</span>
              <span className="t">
                {titleOf(m)}
                <small>{kindOf(m)}</small>
              </span>
              <span className="s" aria-label={open ? `${st.got} of ${st.max} stars` : 'locked'}>
                {!open ? 'locked' : st.got ? `★ ${st.got}/${st.max}` : 'start'}
              </span>
            </>
          )
          return (
            <li key={i} className={st.cleared ? 'cleared' : open ? 'open' : 'locked'}>
              {open ? <a href={href(`learn/${c.id}/${i}`)}>{body}</a> : <span className="row" title={`Clear ${titleOf(c.modules[i - 1])} first`}>{body}</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** two clicks, so progress is never lost to a stray one */
function Reset() {
  const [armed, setArmed] = useState(false)
  return (
    <p className="reset">
      <button
        type="button"
        className="btn ghost"
        onClick={() => (armed ? (reset(), setArmed(false)) : setArmed(true))}
        onBlur={() => setArmed(false)}
      >
        {armed ? 'Click again to forget all progress' : 'Reset progress'}
      </button>
    </p>
  )
}
