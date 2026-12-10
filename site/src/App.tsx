import { useEffect, useState } from 'react'
import { PAGES, go, onLinkClick, typingIn, useRoute } from './lib/route'
import { metaOf } from './lib/seo'
import Statusline from './components/Statusline'
import KeySheet from './components/KeySheet'
import Home from './pages/Home'
import Learn from './pages/Learn'
import Keys from './pages/Keys'

export default function App() {
  const [page = 'home', ...rest] = useRoute()
  const [sheet, setSheet] = useState(false)
  // the old tutorial page is now the Neovim course
  useEffect(() => {
    if (page === 'nvim') go('learn/neovim', true)
  }, [page])

  const meta = metaOf([page, ...rest])
  useEffect(() => {
    document.title = meta.title
    document.querySelector('meta[name=description]')?.setAttribute('content', meta.description)
  }, [meta])

  useEffect(() => {
    addEventListener('click', onLinkClick)
    return () => removeEventListener('click', onLinkClick)
  }, [])

  // The same layer as the desktop: number keys are workspaces, ? is Super+/.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e)) return
      const p = PAGES.find((p) => p.key === e.key)
      if (p) go(p.path)
      else if (e.key === '?') setSheet((s) => !s)
      else if (e.key === 'Escape') setSheet(false)
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        Skip to content
      </a>
      <Statusline page={page} onKeys={() => setSheet(true)} />
      <main id="main" tabIndex={-1}>
        {page === 'learn' ? <Learn rest={rest} /> : page === 'keys' ? <Keys /> : <Home />}
      </main>
      {sheet && <KeySheet onClose={() => setSheet(false)} />}
    </>
  )
}
