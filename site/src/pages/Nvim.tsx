import { Fragment, useMemo, useState, type ReactNode } from 'react'
import shortcutsMd from '../../../nvim/shortcuts.md?raw'
import readmeMd from '../../../nvim/README.md?raw'
import desktopMd from '../../../shortcut.md?raw'
import { mdTables, type MdTable } from '../lib/mdTables'
import NvimDemo from '../components/NvimDemo'

const KIT = mdTables(shortcutsMd)
const LANGS = mdTables(readmeMd).find((t) => t.title === 'Languages')!
const VIMREF = mdTables(desktopMd).filter((t) => t.title.startsWith('Neovim:') && !t.title.includes('this kit'))
const kit = (title: string) => KIT.find((t) => t.title === title)!

/** `code` and **bold** inside table cells */
function inline(s: string): ReactNode {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part,
  )
}

const matches = (r: string[], f: string) => r.join(' ').toLowerCase().includes(f)

function Table({ t, filter = '' }: { t: MdTable; filter?: string }) {
  const rows = filter ? t.rows.filter((r) => matches(r, filter)) : t.rows
  return (
    <table className="ref">
      <thead>
        <tr>
          {t.head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{inline(c)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const CHAPTERS = [
  ['install', 'Install'],
  ['first', 'First launch'],
  ['layout', 'The layout'],
  ['modes', 'Modes in five minutes'],
  ['vscode', 'The keys you already know'],
  ['code', 'Writing code'],
  ['session', 'A whole session'],
  ['git', 'Git'],
  ['trouble', 'When something is off'],
  ['reference', 'Every key'],
] as const

export default function Nvim() {
  const [filter, setFilter] = useState('')
  const f = filter.trim().toLowerCase()
  const refTables = useMemo(() => [...KIT, ...VIMREF], [])
  const hits = f ? refTables.reduce((n, t) => n + t.rows.filter((r) => matches(r, f)).length, 0) : 0

  return (
    <div className="page tut">
      <nav className="toc" aria-label="Chapters">
        <ol>
          {CHAPTERS.map(([id, t]) => (
            <li key={id}>
              <a href={`#/nvim`} onClick={(e) => (e.preventDefault(), document.getElementById(id)?.scrollIntoView())}>
                {t}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="tut-body">
        <header>
          <h1>The Neovim kit, start to finish</h1>
          <p className="lede">
            Neovim set up so your VS Code habits keep working on day one: the explorer on the right, tabs on
            top, a terminal panel, Ctrl+S, Ctrl+P, F12. Underneath it is real Vim, and this tutorial walks you
            from installing it to editing without the mouse.
          </p>
        </header>

        <section id="install">
          <h2>Install</h2>
          <p>From the repo folder, one script does everything. It is safe to run again later to update.</p>
          <pre className="block">bash nvim/install.sh</pre>
          <p>What it does, in order:</p>
          <ol>
            <li>Downloads the latest Neovim release into <code>~/.local/opt/nvim</code> and links <code>~/.local/bin/nvim</code>. The apt package is 0.9, too old for this config.</li>
            <li>Asks for missing system packages (git, curl, unzip, make, gcc, ripgrep, fd-find, xclip) through a polkit dialog. Nothing else needs root.</li>
            <li>Adds the <code>tree-sitter</code> command to <code>~/.local/bin</code>.</li>
            <li>Links <code>~/.config/nvim</code> to <code>nvim/config/</code>. An existing config is kept as <code>nvim.bak-&lt;date&gt;</code>.</li>
            <li>Installs the plugins at the versions pinned in <code>lazy-lock.json</code>, then the language servers, formatters and parsers.</li>
          </ol>
          <p>
            Your terminal needs a Nerd Font for the icons. The zsh kit installs FiraCode Nerd Font and sets it in GNOME
            Terminal. To remove everything: <code>bash nvim/install.sh --uninstall</code>.
          </p>
        </section>

        <section id="first">
          <h2>First launch</h2>
          <p>
            Open a folder, not a file. The folder becomes the workspace: the explorer shows it, search looks inside it,
            the terminal starts in it.
          </p>
          <pre className="block">nvim ~/ai</pre>
          <p>
            Then press <kbd>Space</kbd> and wait half a second. A menu lists every shortcut that starts with Space,
            grouped: <code>f</code> find, <code>g</code> git, <code>l</code> language, <code>u</code> toggles, <code>x</code>{' '}
            problems. You never need to remember a Space key, only that the menu is there. <code>Space f k</code> searches
            all key bindings by name.
          </p>
        </section>

        <section id="layout">
          <h2>The layout</h2>
          <p>
            Try it below: click the editor, then <kbd>Ctrl+B</kbd> for the explorer, <kbd>Ctrl+\</kbd> for the terminal,{' '}
            <kbd>Shift+L</kbd> and <kbd>Shift+H</kbd> to switch tabs, <kbd>Alt+Z</kbd> to run the file.
          </p>
          <NvimDemo />
          <Table t={kit('Layout')} />
          <p>
            In the explorer: <code>a</code> new file (end with <code>/</code> for a folder), <code>r</code> rename,{' '}
            <code>d</code> delete, <code>y</code> / <code>x</code> / <code>p</code> copy, cut, paste, <code>H</code> hidden
            files, <code>?</code> all explorer keys.
          </p>
        </section>

        <section id="modes">
          <h2>Modes in five minutes</h2>
          <p>
            This is the one idea VS Code does not have. Neovim opens in <b>normal mode</b>, where every key is a command:{' '}
            <code>x</code> deletes a character, <code>dd</code> deletes a line, <code>w</code> moves a word. To type text
            you enter <b>insert mode</b> with <code>i</code>, and leave it with <kbd>Esc</kbd>.
          </p>
          <dl className="modes">
            <div>
              <dt>normal</dt>
              <dd>moving and changing. Where you spend most of your time. <kbd>Esc</kbd> always brings you back.</dd>
            </div>
            <div>
              <dt>insert</dt>
              <dd>typing. <code>i</code> before the cursor, <code>a</code> after, <code>o</code> on a new line.</dd>
            </div>
            <div>
              <dt>visual</dt>
              <dd>selecting. <code>v</code> by character, <code>V</code> by line, then an action such as <code>d</code> or <code>y</code>.</dd>
            </div>
            <div>
              <dt>command</dt>
              <dd><code>:</code> opens a command line at the bottom: <code>:w</code> save, <code>:q</code> close, <code>:%s/a/b/g</code> replace.</dd>
            </div>
          </dl>
          <p>
            Commands combine. An action (<code>d</code> delete, <code>c</code> change, <code>y</code> copy) followed by a
            target (<code>w</code> word, <code>$</code> line end, <code>i"</code> inside quotes) does exactly that:{' '}
            <code>ci"</code> changes the text inside the quotes, wherever the cursor is in them. Learn ten of these and you
            edit faster than with a mouse.
          </p>
          <p className="callout">
            Practise them in the <a href="#/learn/vim/0">Vim track</a>: eight short stages in a Vim that runs in this page,
            with a par for every puzzle. Neovim also ships its own lesson: type <code>:Tutor</code>.
          </p>
        </section>

        <section id="vscode">
          <h2>The keys you already know</h2>
          <p>
            These work the way they do in VS Code. GNOME Terminal keeps some keys for itself (<code>Ctrl+Shift+F</code>,{' '}
            <code>Ctrl+Shift+P</code>, <code>Alt+1..9</code>), so those actions have a Space version instead.
          </p>
          <h3>Files and search</h3>
          <Table t={kit('File and search')} />
          <h3>Tabs</h3>
          <Table t={kit('Tabs')} />
          <h3>Editing</h3>
          <Table t={kit('Editing')} />
          <p>
            Files save themselves one second after you stop typing. <kbd>Ctrl+S</kbd> saves and formats.
          </p>
        </section>

        <section id="code">
          <h2>Writing code</h2>
          <p>
            Language servers give completion, errors as you type, go to definition and rename for each language below.
            The install script sets them up; <code>:Mason</code> lists them.
          </p>
          <Table t={LANGS} />
          <p>
            Suggestions pop up as you type: <kbd>Tab</kbd> or <kbd>Enter</kbd> accepts. Problems show in the margin;{' '}
            <code>Space e</code> explains the one on this line and <kbd>Alt+Enter</kbd> offers fixes.
          </p>
          <Table t={kit('Code (language servers)')} />
        </section>

        <section id="session">
          <h2>A whole session</h2>
          <p>One real task from start to end, every step on the keyboard.</p>
          <ol className="steps">
            <li><code>nvim ~/ai/site</code> opens the project with the explorer.</li>
            <li><kbd>Ctrl+P</kbd>, type <code>app</code>, <kbd>Enter</kbd>: <code>App.tsx</code> opens in a tab.</li>
            <li><code>Space f g</code>, type <code>useState</code>: every use across the project, with a preview. <kbd>Enter</kbd> jumps there.</li>
            <li>Put the cursor on a name and press <kbd>F2</kbd> to rename it everywhere.</li>
            <li><code>ciw</code> changes a word, <code>ci"</code> a string, and <code>.</code> repeats the change on the next one.</li>
            <li><kbd>Ctrl+S</kbd> formats with prettier and saves. A red mark in the margin? <kbd>Alt+Enter</kbd>.</li>
            <li><kbd>Ctrl+\</kbd> opens the terminal panel: run <code>npm run dev</code>. <kbd>Ctrl+K</kbd> moves you back up to the code.</li>
            <li><code>Space g g</code> opens lazygit: <kbd>Space</kbd> stages a file, <kbd>c</kbd> commits, <kbd>P</kbd> pushes.</li>
            <li><kbd>Ctrl+Q</kbd> quits and asks about anything unsaved.</li>
          </ol>
        </section>

        <section id="git">
          <h2>Git</h2>
          <p>Changed lines are marked in the margin as you edit. Lazygit needs <code>lazygit</code> installed; the zsh kit adds it.</p>
          <Table t={kit('Git')} />
        </section>

        <section id="trouble">
          <h2>When something is off</h2>
          <Table t={kit('Commands')} />
          <ul>
            <li>Icons show as boxes: the terminal font is not a Nerd Font. Pick FiraCode Nerd Font in the terminal profile.</li>
            <li>
              No completion in a Kotlin or Android project: the server reads the Gradle build, so the project needs its own{' '}
              <code>gradlew</code>.
            </li>
            <li>A file owned by root will not save: <code>Space W</code> (or <code>:SudoWrite</code>) saves it through a polkit dialog.</li>
            <li>Left out on purpose: GitHub Copilot, a debugger and the minimap.</li>
          </ul>
        </section>

        <section id="reference">
          <h2>Every key</h2>
          <p>
            The kit's keys, then the Vim keys from the desktop's shortcut sheet (<kbd>Super+/</kbd> shows the same sheet
            on screen). Type to filter.
          </p>
          <label className="filter">
            <span>filter</span>
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="rename, ciw, Ctrl+P" spellCheck={false} />
            {f && <span className="dim">{hits} {hits === 1 ? 'match' : 'matches'}</span>}
          </label>
          {refTables.map((t) =>
            !f || t.rows.some((r) => matches(r, f)) ? (
              <Fragment key={t.title}>
                <h3>{t.title.replace(/^Neovim: /, 'Vim: ')}</h3>
                <Table t={t} filter={f} />
              </Fragment>
            ) : null,
          )}
          {f && !hits && <p className="dim">Nothing matches “{filter}”. Try a word from the action, like save or split.</p>}
        </section>
      </article>
    </div>
  )
}
