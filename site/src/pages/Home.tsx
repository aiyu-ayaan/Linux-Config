import { useState } from 'react'
import { KITS } from '../data/kits'

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="cmd">
      <code>{text}</code>
      <button type="button" onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true))}>
        {done ? 'copied' : 'copy'}
      </button>
    </div>
  )
}

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>
          A Linux desktop
          <br />
          you drive from
          <br />
          the keyboard.
        </h1>
        <p className="lede">
          Everything that makes this laptop mine, in one repo: a terminal-style GNOME shell, a zsh that
          finishes my sentences, Neovim with VS Code keys, one colour palette for every tool. Each folder
          is a kit you can copy to another machine and run.
        </p>
        <p className="keys-hint">
          This page works the same way. Press <kbd>2</kbd> to start learning, <kbd>3</kbd> for the
          Neovim tutorial, <kbd>?</kbd> for every key.
        </p>
        <Copy text="git clone https://github.com/aiyu-ayaan/Linux-Config && cd Linux-Config" />
      </section>

      <section className="kits" aria-labelledby="kits-h">
        <h2 id="kits-h">The kits</h2>
        <p className="dim">Each installer is safe to re-run and has a way back.</p>
        {KITS.map((k) => (
          <article className="kit" key={k.path} id={k.path.replace('/', '')}>
            <div className="kit-text">
              <code className="kit-path">{k.path}</code>
              <h3>{k.name}</h3>
              <p>{k.what}</p>
              <ul>
                {k.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <Copy text={k.install} />
              <a className="more" href={k.doc}>
                {k.doc.startsWith('#') ? 'Read the tutorial' : 'Read the kit notes'}
              </a>
            </div>
            <div className="kit-demo">{k.demo}</div>
          </article>
        ))}
      </section>

      <section className="next">
        <h2>Learn the keys by playing</h2>
        <p>
          New to the terminal or to Vim? The learn page has two tracks in short stages: a shell with a
          pretend file system where you can break nothing, and a Vim editor where every puzzle has a par.
          Progress stays in this browser.
        </p>
        <a className="btn" href="#/learn">
          Start the first stage
        </a>
      </section>

      <footer className="foot">
        <a href="https://github.com/aiyu-ayaan/Linux-Config">aiyu-ayaan/Linux-Config</a>
        <span className="dim">Linux Mint 22.3, GNOME 46 on X11</span>
      </footer>
    </>
  )
}
