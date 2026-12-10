import type { ReactNode } from 'react'
import shortcutsMd from '../../../nvim/shortcuts.md?raw'
import readmeMd from '../../../nvim/README.md?raw'
import desktopMd from '../../../shortcut.md?raw'
import { mdTables } from '../lib/mdTables'
import RefTable from '../components/RefTable'
import NvimDemo from '../components/NvimDemo'
import ClipDemo from '../components/ClipDemo'
import { drill, mcq, type Question } from './quiz'

/** a module you read, then check with a short quiz */
export type Lesson = { id: string; title: string; blurb: string; body: () => ReactNode; quiz: Question[] }

// the key tables are read from the repo's own docs, so lessons, quizzes and the keys page never drift apart
export const KIT = mdTables(shortcutsMd)
export const LANGS = mdTables(readmeMd).find((t) => t.title === 'Languages')!
const SHEET = mdTables(desktopMd)
export const VIMREF = SHEET.filter((t) => t.title.startsWith('Neovim:') && !t.title.includes('this kit'))
export const DESKTOP = SHEET.filter((t) => !t.title.startsWith('Neovim:'))
const kit = (title: string) => KIT.find((t) => t.title === title)!
const sheet = (title: string) => SHEET.find((t) => t.title === title)!

/* ---------- Neovim kit ---------- */

export const NVIM_LESSONS: Record<string, Lesson> = {
  install: {
    id: 'n-install',
    title: 'Install and first launch',
    blurb: 'One script, then open a folder.',
    body: () => (
      <>
        <p>From the repo folder, one script does everything. It is safe to run again later to update.</p>
        <pre className="block">bash nvim/install.sh</pre>
        <ol>
          <li>Downloads the latest Neovim release into <code>~/.local/opt/nvim</code> and links <code>~/.local/bin/nvim</code>. The apt package is 0.9, too old for this config.</li>
          <li>Asks for missing system packages (git, curl, unzip, make, gcc, ripgrep, fd-find, xclip) through a polkit dialog. Nothing else needs root.</li>
          <li>Links <code>~/.config/nvim</code> to <code>nvim/config/</code>. An existing config is kept as <code>nvim.bak-&lt;date&gt;</code>.</li>
          <li>Installs the plugins at the versions pinned in <code>lazy-lock.json</code>, then the language servers, formatters and parsers.</li>
        </ol>
        <p>
          Your terminal needs a Nerd Font for the icons; the zsh kit installs FiraCode Nerd Font. To remove everything:{' '}
          <code>bash nvim/install.sh --uninstall</code>.
        </p>
        <h3>First launch</h3>
        <p>Open a folder, not a file. The folder becomes the workspace: the explorer shows it, search looks inside it, the terminal starts in it.</p>
        <pre className="block">nvim ~/ai</pre>
        <p>
          Then press <kbd>Space</kbd> and wait half a second. A menu lists every shortcut that starts with Space, grouped:{' '}
          <code>f</code> find, <code>g</code> git, <code>l</code> language, <code>u</code> toggles, <code>x</code> problems. You
          never need to remember a Space key, only that the menu is there.
        </p>
      </>
    ),
    quiz: [
      mcq('Why does the script download Neovim instead of using apt?', ['The apt package is 0.9, too old for this config', 'apt needs a password', 'apt has no Neovim package', 'To get a nightly build']),
      mcq('You already had a `~/.config/nvim`. What happens to it?', ['It is kept as `nvim.bak-<date>`', 'It is deleted', 'It is merged into the kit', 'The install stops']),
      mcq('What do you open, to get the explorer and project search?', ['A folder, like `nvim ~/ai`', 'One file at a time', 'Nothing, then `:e`', 'Only the kit folder']),
      mcq('You forgot a shortcut that starts with Space. What now?', ['Press `Space` and wait for the menu', 'Read `lazy-lock.json`', 'Reinstall the kit', 'Press `F1`']),
      mcq('Icons show up as empty boxes. Why?', ['The terminal font is not a Nerd Font', 'A parser is missing', 'The colour scheme failed', 'Neovim is too old']),
    ],
  },

  layout: {
    id: 'n-layout',
    title: 'The layout',
    blurb: 'Explorer, tabs, terminal panel.',
    body: () => (
      <>
        <p>
          Click the editor below, then try <kbd>Ctrl+B</kbd> for the explorer, <kbd>Ctrl+\</kbd> for the terminal,{' '}
          <kbd>Shift+L</kbd> and <kbd>Shift+H</kbd> to switch tabs, <kbd>Alt+Z</kbd> to run the file.
        </p>
        <NvimDemo />
        <RefTable t={kit('Layout')} />
        <p>
          In the explorer: <code>a</code> new file (end the name with <code>/</code> for a folder), <code>r</code> rename,{' '}
          <code>d</code> delete, <code>y</code> / <code>x</code> / <code>p</code> copy, cut, paste, <code>H</code> hidden files,{' '}
          <code>?</code> all explorer keys.
        </p>
      </>
    ),
    quiz: [
      ...drill('n-layout', [kit('Layout')], 4, KIT),
      mcq('In the explorer, how do you make a folder?', ['`a`, then a name ending in `/`', '`m`, then the name', '`Ctrl+N`', '`:mkdir`']),
    ],
  },

  modes: {
    id: 'n-modes',
    title: 'Modes in five minutes',
    blurb: 'The one idea VS Code does not have.',
    body: () => (
      <>
        <p>
          Neovim opens in <b>normal mode</b>, where every key is a command: <code>x</code> deletes a character, <code>dd</code> deletes
          a line, <code>w</code> moves a word. To type text you enter <b>insert mode</b> with <code>i</code>, and leave it with{' '}
          <kbd>Esc</kbd>.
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
            <dd><code>:</code> opens a command line: <code>:w</code> save, <code>:q</code> close, <code>:%s/a/b/g</code> replace.</dd>
          </div>
        </dl>
        <p>
          Commands combine. An action (<code>d</code> delete, <code>c</code> change, <code>y</code> copy) followed by a target
          (<code>w</code> word, <code>$</code> line end, <code>i"</code> inside quotes) does exactly that: <code>ci"</code> changes
          the text inside the quotes. The next stages are puzzles in a small Vim that runs in this page; Neovim also ships its own
          lesson, <code>:Tutor</code>.
        </p>
      </>
    ),
    quiz: [
      mcq('Which mode does Neovim start in?', ['normal', 'insert', 'visual', 'command']),
      mcq('You are typing in insert mode. Which key takes you back?', ['`Esc`', '`q`', '`Ctrl+S`', '`:`']),
      mcq('What does `ci"` do?', ['Changes the text inside the quotes', 'Copies the line', 'Inserts a quote', 'Deletes up to the next quote']),
      mcq('Which key selects whole lines?', ['`V`', '`v`', '`i`', '`a`']),
      mcq('In normal mode, what does `dd` do?', ['Deletes the line', 'Duplicates the line', 'Deletes a character', 'Nothing until you press Enter']),
    ],
  },

  vscode: {
    id: 'n-vscode',
    title: 'The keys you already know',
    blurb: 'Ctrl+S, Ctrl+P, Ctrl+/ and friends.',
    body: () => (
      <>
        <p>
          These work the way they do in VS Code. GNOME Terminal keeps some keys for itself (<code>Ctrl+Shift+F</code>,{' '}
          <code>Ctrl+Shift+P</code>, <code>Alt+1..9</code>), so those actions have a Space version instead. Files save themselves
          one second after you stop typing; <kbd>Ctrl+S</kbd> saves and formats.
        </p>
        <h3>Files and search</h3>
        <RefTable t={kit('File and search')} />
        <h3>Tabs</h3>
        <RefTable t={kit('Tabs')} />
        <h3>Editing</h3>
        <RefTable t={kit('Editing')} />
      </>
    ),
    quiz: [
      ...drill('n-vscode', [kit('File and search'), kit('Tabs'), kit('Editing')], 5, KIT),
      mcq('When does a file save on its own?', ['One second after you stop typing', 'Every minute', 'Only on `Ctrl+S`', 'When you quit']),
      mcq('Why do some VS Code keys have a Space version here?', ['GNOME Terminal keeps those keys for itself', 'Vim has no Ctrl keys', 'They are slower', 'To match Emacs']),
    ],
  },

  files: {
    id: 'n-files',
    title: 'Files, tabs and splits',
    blurb: 'Plain Vim commands under the kit keys.',
    body: () => (
      <>
        <p>
          The kit keys sit on top of Vim's own commands, and those still work. They are worth knowing: every Vim you sit at, on a
          server or a friend's laptop, has them.
        </p>
        <h3>Files and tabs</h3>
        <RefTable t={sheet('Neovim: files and tabs')} />
        <h3>Windows and splits</h3>
        <RefTable t={sheet('Neovim: windows and splits')} />
        <h3>Explorer</h3>
        <RefTable t={sheet('Neovim: explorer (Ctrl+B)')} />
      </>
    ),
    quiz: drill('n-files', [sheet('Neovim: files and tabs'), sheet('Neovim: windows and splits'), sheet('Neovim: explorer (Ctrl+B)')], 6, VIMREF),
  },

  code: {
    id: 'n-code',
    title: 'Writing code',
    blurb: 'Completion, errors, go to definition.',
    body: () => (
      <>
        <p>
          Language servers give completion, errors as you type, go to definition and rename for each language below. The install
          script sets them up; <code>:Mason</code> lists them.
        </p>
        <RefTable t={LANGS} />
        <p>
          Suggestions pop up as you type: <kbd>Tab</kbd> or <kbd>Enter</kbd> accepts. Problems show in the margin; <code>Space e</code>{' '}
          explains the one on this line and <kbd>Alt+Enter</kbd> offers fixes.
        </p>
        <RefTable t={kit('Code (language servers)')} />
      </>
    ),
    quiz: [
      ...drill('n-code', [kit('Code (language servers)')], 5, KIT),
      mcq('Which command lists the language servers?', ['`:Mason`', '`:Tutor`', '`:sort`', '`:wq`']),
    ],
  },

  git: {
    id: 'n-git',
    title: 'Git, and a whole session',
    blurb: 'One real task, start to end.',
    body: () => (
      <>
        <ol className="steps">
          <li><code>nvim ~/ai/site</code> opens the project with the explorer.</li>
          <li><kbd>Ctrl+P</kbd>, type <code>app</code>, <kbd>Enter</kbd>: <code>App.tsx</code> opens in a tab.</li>
          <li><code>Space f g</code>, type <code>useState</code>: every use across the project, with a preview.</li>
          <li>Put the cursor on a name and press <kbd>F2</kbd> to rename it everywhere.</li>
          <li><code>ciw</code> changes a word, <code>ci"</code> a string, and <code>.</code> repeats the change on the next one.</li>
          <li><kbd>Ctrl+S</kbd> formats and saves. A red mark in the margin? <kbd>Alt+Enter</kbd>.</li>
          <li><kbd>Ctrl+\</kbd> opens the terminal panel: run <code>npm run dev</code>. <kbd>Ctrl+K</kbd> moves you back up to the code.</li>
          <li><code>Space g g</code> opens lazygit: <kbd>Space</kbd> stages a file, <kbd>c</kbd> commits, <kbd>P</kbd> pushes.</li>
          <li><kbd>Ctrl+Q</kbd> quits and asks about anything unsaved.</li>
        </ol>
        <h3>Git</h3>
        <p>Changed lines are marked in the margin as you edit. Lazygit needs <code>lazygit</code> installed; the zsh kit adds it.</p>
        <RefTable t={kit('Git')} />
        <h3>When something is off</h3>
        <RefTable t={kit('Commands')} />
        <ul>
          <li>No completion in a Kotlin or Android project: the server reads the Gradle build, so the project needs its own <code>gradlew</code>.</li>
          <li>A file owned by root will not save: <code>Space W</code> (or <code>:SudoWrite</code>) saves it through a polkit dialog.</li>
        </ul>
      </>
    ),
    quiz: [
      ...drill('n-git', [kit('Git')], 3, KIT),
      mcq('In lazygit, which key stages a file?', ['`Space`', '`s`', '`a`', '`Enter`']),
      mcq('You are in the terminal panel. How do you get back to the code?', ['`Ctrl+K`', '`Ctrl+B`', '`Ctrl+Q`', '`Shift+L`']),
      mcq('A file owned by root will not save. What saves it?', ['`Space W`', '`Ctrl+S` twice', '`:q!`', 'Restarting Neovim']),
    ],
  },
}

/* ---------- Desktop ---------- */

const desk = (id: string, title: string, blurb: string, intro: ReactNode, n = 5, extra?: () => ReactNode): Lesson => ({
  id,
  title,
  blurb,
  body: () => (
    <>
      <p>{intro}</p>
      {extra?.()}
      <RefTable t={sheet(title)} />
    </>
  ),
  quiz: drill(id, [sheet(title)], n, DESKTOP),
})

export const DESKTOP_LESSONS: Lesson[] = [
  desk('d-launch', 'Launch', 'Open apps without the mouse.', <>Every app you use daily has its own key. The rest are one <kbd>Super</kbd> press away: type the name and press Enter.</>),
  desk('d-windows', 'Windows', 'Move, tile, close.', <>These keys move, resize and close the focused window.</>, 6),
  desk('d-workspaces', 'Workspaces', 'One task per workspace.', <>Each workspace shows as a numbered tab in the top bar. This site's tabs work the same way: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>.</>),
  desk('d-system', 'System', 'Lock, settings, the shortcut sheet.', <><kbd>Super+/</kbd> shows this sheet on screen, any time.</>),
  desk('d-clip', 'Clipboard and screenshots', 'Super+V and the screenshot keys.', <>Try the clipboard history: click it, then arrows or <kbd>j</kbd> <kbd>k</kbd> to choose, <kbd>Enter</kbd> to paste.</>, 5, () => <ClipDemo />),
  {
    id: 'd-all',
    title: 'Boss: all of it',
    blurb: 'Ten keys from every part of the sheet.',
    body: () => <p>No reading this time. Ten questions from every part of the desktop sheet; the earlier lessons have the tables.</p>,
    quiz: drill('d-all', DESKTOP, 10),
  },
]
