import { useEffect, useRef } from 'react'

const KEYS: [string, string][] = [
  ['1  2  3', 'home, learn, nvim'],
  ['?', 'this sheet'],
  ['Esc', 'close it, or leave a game'],
  ['Tab', 'move between links and demos'],
  ['click a game', 'it takes the keyboard until Esc'],
]

/** Site version of the desktop's Super+/ sheet. */
export default function KeySheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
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
