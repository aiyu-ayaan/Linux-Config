import { useState } from 'react'

const TABS = ['App.tsx', 'keymaps.lua', 'Main.java']
const CODE: Record<string, string[]> = {
  'App.tsx': [
    "import { useState } from 'react'",
    '',
    'export function Counter() {',
    '  const [n, setN] = useState(0)',
    '  return <button onClick={() => setN(n + 1)}>{n}</button>',
    '}',
  ],
  'keymaps.lua': [
    'local map = vim.keymap.set',
    '',
    'map({ "n", "i", "v" }, "<C-s>", "<Cmd>write<CR><Esc>")',
    'map("n", "<S-l>", "<Cmd>BufferLineCycleNext<CR>")',
    'map("n", "<leader>|", "<Cmd>vsplit<CR>")',
  ],
  'Main.java': [
    'public class Main {',
    '  public static void main(String[] args) {',
    '    System.out.println("hello from jdtls");',
    '  }',
    '}',
  ],
}
const TREE = ['  src', '    App.tsx', '    main.tsx', '  lua', '    keymaps.lua', '  Main.java', '  README.md']

/** The kit's layout in miniature. Focus it, then use the kit's own keys. */
export default function NvimDemo() {
  const [tab, setTab] = useState(0)
  const [tree, setTree] = useState(true)
  const [term, setTerm] = useState(false)
  const [ran, setRan] = useState(false)
  const name = TABS[tab]

  function key(e: React.KeyboardEvent) {
    const k = e.key.toLowerCase()
    if (e.ctrlKey && k === 'b') setTree((t) => !t)
    else if (e.ctrlKey && (k === '\\' || k === '`')) setTerm((t) => !t)
    else if (e.shiftKey && k === 'l') setTab((t) => (t + 1) % TABS.length)
    else if (e.shiftKey && k === 'h') setTab((t) => (t + TABS.length - 1) % TABS.length)
    else if (e.altKey && k === 'z') (setTerm(true), setRan(true))
    else return
    e.preventDefault()
  }

  return (
    <div className="nv" tabIndex={0} onKeyDown={key} data-captures-keys aria-label="Neovim layout demo. Ctrl+B explorer, Ctrl+backslash terminal, Shift+L and Shift+H tabs, Alt+Z run.">
      <div className="nv-tabs">
        {TABS.map((t, i) => (
          <button type="button" key={t} className={i === tab ? 'on' : ''} onClick={() => setTab(i)} tabIndex={-1}>
            {t}
          </button>
        ))}
      </div>
      <div className="nv-mid">
        <pre className="nv-code">
          {CODE[name].map((l, i) => (
            <div key={i}>
              <span className="nv-ln">{i + 1}</span>
              {l || ' '}
            </div>
          ))}
        </pre>
        {tree && (
          <pre className="nv-tree">
            <b> ~/demo</b>
            {'\n' + TREE.map((t) => (t.trim() === name ? '▌' + t.slice(1) : t)).join('\n')}
          </pre>
        )}
      </div>
      {term && (
        <pre className="nv-term">
          {ran ? `❯ run ${name}\n` + (name === 'Main.java' ? 'hello from jdtls' : name.endsWith('lua') ? 'ok' : 'vite v8 ready in 212 ms') : '❯ '}
        </pre>
      )}
      <div className="nv-status">
        <span className="nv-mode">NORMAL</span> <span>{name}</span>
        <span className="nv-hint">
          <button type="button" onClick={() => setTree((t) => !t)}>Ctrl+B</button>
          <button type="button" onClick={() => setTerm((t) => !t)}>Ctrl+\</button>
          <button type="button" onClick={() => setTab((t) => (t + 1) % TABS.length)}>Shift+L</button>
          <button type="button" onClick={() => (setTerm(true), setRan(true))}>Alt+Z</button>
        </span>
      </div>
    </div>
  )
}
