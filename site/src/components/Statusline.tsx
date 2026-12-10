import { useEffect, useState } from 'react'
import { PAGES, href } from '../lib/route'
import { level, useProgress } from '../lib/progress'

const TITLES: Record<string, string> = {
  home: 'tty-desktop: the kits',
  learn: 'learn: Linux, Neovim, the desktop',
  keys: 'keys: every shortcut on one page',
}

/** The tty top bar: workspace tabs on the left, focused title in the middle, readouts on the right. */
export default function Statusline({ page, onKeys }: { page: string; onKeys: () => void }) {
  const { xp, streak } = useProgress()
  const lv = level(xp)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])

  return (
    <header className="bar">
      <nav className="bar-ws" aria-label="Pages">
        {PAGES.map((p) => (
          <a key={p.path} href={href(p.path)} aria-current={page === p.path ? 'page' : undefined}>
            {p.key}:{p.label}
          </a>
        ))}
      </nav>
      <span className="bar-title">{TITLES[page] ?? TITLES.home}</span>
      <span className="bar-right">
        <a href={href('learn')} title={`${lv.rank}, ${lv.into}/${lv.span} XP to the next level`}>
          lv {lv.n} <b>{xp}xp</b>
        </a>
        {streak.days > 1 && <span title="Days in a row">{streak.days}d</span>}
        <button type="button" onClick={onKeys} aria-label="Show keyboard shortcuts">
          ?
        </button>
        <time>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
      </span>
    </header>
  )
}
