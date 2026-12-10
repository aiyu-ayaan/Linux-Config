import { useState } from 'react'

const HISTORY = [
  'git push origin master',
  'https://github.com/aiyu-ayaan/Linux-Config',
  '#cba6f7',
  'sudo bash perf/apply.sh --undo',
  'bash nvim/install.sh',
  'Screenshot from 2026-12-09 21-14-02.png',
]

/** The Win+V popup: arrows pick, Enter pastes into the field, Delete forgets an entry. */
export default function ClipDemo() {
  const [items, setItems] = useState(HISTORY)
  const [sel, setSel] = useState(0)
  const [pasted, setPasted] = useState('')

  function key(e: React.KeyboardEvent) {
    const k = e.key
    if (k === 'ArrowDown' || k === 'j') setSel((s) => Math.min(items.length - 1, s + 1))
    else if (k === 'ArrowUp' || k === 'k') setSel((s) => Math.max(0, s - 1))
    else if (k === 'Enter') setPasted(items[sel] ?? '')
    else if (k === 'Delete' || k === 'x') {
      setItems((it) => it.filter((_, i) => i !== sel))
      setSel((s) => Math.max(0, Math.min(s, items.length - 2)))
    } else return
    e.preventDefault()
  }

  return (
    <div className="clip">
      <div className="clip-field" aria-live="polite">
        <span className="dim">paste target:</span> {pasted || <span className="dim">nothing yet</span>}
      </div>
      <div
        className="clip-pop"
        tabIndex={0}
        role="listbox"
        aria-label="Clipboard history. Arrow keys choose, Enter pastes, Delete removes."
        aria-activedescendant={`clip-${sel}`}
        onKeyDown={key}
        data-captures-keys
      >
        <div className="clip-head">clipboard history</div>
        {items.length === 0 && <div className="dim clip-empty">empty: copy something</div>}
        {items.map((t, i) => (
          <div
            key={t}
            id={`clip-${i}`}
            role="option"
            aria-selected={i === sel}
            onMouseEnter={() => setSel(i)}
            onClick={() => setPasted(t)}
          >
            {t}
          </div>
        ))}
        <div className="clip-foot dim">↑↓ choose   Enter paste   Del forget</div>
      </div>
    </div>
  )
}
