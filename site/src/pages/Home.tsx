import { COURSES } from '../learn/courses'
import { useState } from 'react'
import { KITS } from '../data/kits'
import { href } from '../lib/route'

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
        <div className="hero-text">
        <h1>A Linux desktop you drive from the keyboard.</h1>
        <p className="lede">
          Everything that makes this laptop mine, in one repo: a terminal-style GNOME shell, a zsh that
          finishes my sentences, Neovim with VS Code keys, one colour palette for every tool. Each folder
          is a kit you can copy to another machine and run.
        </p>
        <p className="keys-hint">
          This page works the same way. Press <kbd>2</kbd> to start learning, <kbd>3</kbd> for every
          key, <kbd>?</kbd> for this site's own keys.
        </p>
        <Copy text="git clone https://github.com/aiyu-ayaan/tty-desktop" />
        </div>
        <figure className="film">
          <video
            src={`${import.meta.env.BASE_URL}intro.mp4`}
            poster={`${import.meta.env.BASE_URL}intro-poster.jpg`}
            muted
            loop
            playsInline
            controls
            autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches}
            aria-label="14-second intro: the desktop's statusline, a Linux task in the practice shell, a Vim puzzle solved in three keys, a stage cleared."
          />
          <figcaption>Made with HyperFrames from the site's own pieces.</figcaption>
        </figure>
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
                {k.doc.startsWith('/') ? 'Read the tutorial' : 'Read the kit notes'}
              </a>
            </div>
            <div className="kit-demo">{k.demo}</div>
          </article>
        ))}
      </section>

      <section className="next" aria-labelledby="learn-h">
        <h2 id="learn-h">Then learn to drive it</h2>
        <p>
          Three short courses teach what the kits assume you know. You play most of it: a shell with a
          pretend file system, a small Vim where every puzzle has a par, quizzes on the desktop keys.
          Progress stays in this browser.
        </p>
        <ul className="home-courses">
          {COURSES.map((c) => (
            <li key={c.id}>
              <a href={href(`learn/${c.id}`)}>
                <b>{c.title}</b> <span className="dim">{c.modules.length} modules</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer className="foot">
        <a href="https://github.com/aiyu-ayaan/tty-desktop">aiyu-ayaan/tty-desktop</a>
        <span className="dim">Linux Mint 22.3, GNOME 46 on X11</span>
      </footer>
    </>
  )
}
