import { useState } from 'react'

export const MOCHA: [string, string][] = [
  ['crust', '#11111b'], ['base', '#1e1e2e'], ['surface0', '#313244'], ['overlay0', '#6c7086'],
  ['text', '#cdd6f4'], ['mauve', '#cba6f7'], ['pink', '#f5c2e7'], ['red', '#f38ba8'],
  ['peach', '#fab387'], ['yellow', '#f9e2af'], ['green', '#a6e3a1'], ['blue', '#89b4fa'],
]

/** Every Catppuccin Mocha colour this repo uses; click one to copy its hex. */
export default function Palette() {
  const [copied, setCopied] = useState('')
  return (
    <div className="pal">
      {MOCHA.map(([n, hex]) => (
        <button
          type="button"
          key={n}
          style={{ ['--c' as string]: hex }}
          onClick={() => navigator.clipboard?.writeText(hex).then(() => setCopied(hex))}
        >
          <i />
          <span>{n}</span>
          <code>{hex}</code>
        </button>
      ))}
      <p className="dim" aria-live="polite">
        {copied ? `copied ${copied}` : 'click a colour to copy it'}
      </p>
    </div>
  )
}
