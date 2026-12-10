import { useEffect, useRef } from 'react'

const KEYS: [string, string][] = [
  ['1  2  3', 'home, learn, nvim'],
  ['?', 'this sheet'],
  ['Esc', 'close this sheet'],
  ['Tab', 'move between links and demos'],
  ['click a game', 'it takes the keyboard; click outside it to leave'],
]

/** Site version of the desktop's Super+/ sheet. */
export default function KeySheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // no close() on cleanup: StrictMode's re-run would fire onClose and dismiss it at once
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <h2>keys</h2>
      <dl>
        {KEYS.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        The desktop's own sheet (every GNOME, tty and Neovim binding) is <code>Super+/</code>, from{' '}
        <a href="https://github.com/aiyu-ayaan/Linux-Config/blob/master/shortcut.md">shortcut.md</a>.
      </p>
      <form method="dialog">
        <button>close</button>
      </form>
    </dialog>
  )
}
