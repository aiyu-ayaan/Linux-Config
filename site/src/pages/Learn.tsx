import { useState } from 'react'
import { level, reset, useProgress } from '../lib/progress'
import { LINUX } from '../learn/linuxStages'
import { VIM } from '../learn/vimStages'
import { BADGES, earned, stageStars, unlocked } from '../learn/badges'
import ShellGame from '../learn/ShellGame'
import VimGame from '../learn/VimGame'

export default function Learn({ rest }: { rest: string[] }) {
  const [track, n] = rest
  const s = Number(n)
  const p = useProgress()
  if ((track === 'linux' || track === 'vim') && Number.isInteger(s)) {
    const list = track === 'linux' ? LINUX : VIM
    if (s >= 0 && s < list.length && unlocked(p, track, s))
      return track === 'linux' ? <ShellGame key={s} stage={s} /> : <VimGame key={s} stage={s} />
  }
  return <Map />
}

function Map() {
  const p = useProgress()
  const lv = level(p.xp)
  const have = earned(p)
  return (
    <div className="page learn">
      <section className="player" aria-label="Your progress">
        <div>
          <h1>Learn</h1>
          <p className="lede">
            Two tracks, a few minutes per stage. The Linux track is a shell with a pretend file system,
            so nothing you type can hurt this computer. The Vim track is a small Vim: reach the target
            text in as few keys as you can.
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

      <div className="tracks">
        <Track name="linux" title="Linux" blurb="The shell, from pwd to pipes and processes." stages={LINUX.map((x) => x.title)} />
        <Track name="vim" title="Vim" blurb="Modes, motions, text objects, macros. The keys the Neovim kit is built on." stages={VIM.map((x) => x.title)} />
      </div>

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

function Track({ name, title, blurb, stages }: { name: 'linux' | 'vim'; title: string; blurb: string; stages: string[] }) {
  const p = useProgress()
  return (
    <section className="track" aria-labelledby={`t-${name}`}>
      <h2 id={`t-${name}`}>{title}</h2>
      <p className="dim">{blurb}</p>
      <ol>
        {stages.map((t, i) => {
          const st = stageStars(p, name, i)
          const open = unlocked(p, name, i)
          const state = st.cleared ? 'cleared' : open ? 'open' : 'locked'
          return (
            <li key={t} className={state}>
              {open ? (
                <a href={`#/learn/${name}/${i}`}>
                  <span className="n">{i + 1}</span>
                  <span className="t">{t}</span>
                  <span className="s" aria-label={`${st.got} of ${st.max} stars`}>
                    {st.got > 0 ? `★ ${st.got}/${st.max}` : 'start'}
                  </span>
                </a>
              ) : (
                <span className="row" title={`Clear ${stages[i - 1]} first`}>
                  <span className="n">{i + 1}</span>
                  <span className="t">{t}</span>
                  <span className="s">locked</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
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
