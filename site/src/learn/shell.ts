/**
 * A pretend shell for the Linux track: an in-memory file system and the commands a beginner meets
 * first. Supports quotes, ~, * globs in the current folder, pipes, > and >>, && and ;, and running
 * an executable script with ./name. Nothing here touches the real machine.
 */

export type File = { kind: 'file'; text: string; mode: number }
export type Dir = { kind: 'dir'; items: Record<string, Node>; mode: number }
export type Node = File | Dir

export const HOME = '/home/you'
const USER = 'you'

const file = (text: string, mode = 0o644): File => ({ kind: 'file', text, mode })
const dir = (items: Record<string, Node> = {}, mode = 0o755): Dir => ({ kind: 'dir', items, mode })

/** The starting file system: a home folder with some notes, logs and a project to poke at. */
export function startingTree(): Dir {
  return dir({
    etc: dir({ hostname: file('tuf\n'), 'os-release': file('NAME="Linux Mint"\nVERSION="22.3"\nID=linuxmint\n') }),
    tmp: dir(),
    var: dir({ log: dir({ 'syslog': file(SYSLOG) }) }),
    home: dir({
      you: dir({
        '.zshrc': file('export EDITOR=nvim\nalias ll="eza -l --icons"\n'),
        '.secret': file('the hidden file was here all along\n'),
        notes: dir({
          'todo.txt': file('buy coffee\nfix the fan\nlearn vim\nclean the fan\nlearn grep\n'),
          'ideas.md': file('# Ideas\n- a shell game\n- a vim game\n'),
        }),
        logs: dir({ 'app.log': file(APPLOG), 'old.log': file('nothing to see\n') }),
        projects: dir({
          site: dir({ 'index.html': file('<h1>hello</h1>\n'), 'README.md': file('# site\nrun with npm run dev\n') }),
          'hello.sh': file('echo hello from a script\necho you ran $0\n'),
        }),
        'fruits.txt': file('banana\napple\ncherry\napple\nbanana\napple\n'),
      }),
    }),
  })
}

const APPLOG = [
  '09:00:01 INFO  server started on :8080',
  '09:00:07 INFO  GET /',
  '09:01:12 WARN  slow request: 1200 ms',
  '09:02:44 ERROR database timeout',
  '09:02:45 INFO  retrying',
  '09:03:10 ERROR database timeout',
  '09:04:00 INFO  GET /health',
  '09:05:31 ERROR disk almost full',
].join('\n') + '\n'
const SYSLOG = 'Dec 10 09:00:00 tuf kernel: zram0: detected capacity change\nDec 10 09:00:02 tuf earlyoom: mem avail 88%\n'

const PS = [
  { pid: 1, cmd: 'systemd' },
  { pid: 812, cmd: 'gnome-shell' },
  { pid: 1337, cmd: 'chrome' },
  { pid: 2048, cmd: 'zsh' },
  { pid: 4242, cmd: 'frozen-app' },
]

export type Result = { out: string; ok: boolean }

export class Shell {
  root: Dir
  cwd = HOME
  prev = HOME
  history: string[] = []
  procs = [...PS]
  vars: Record<string, string> = { HOME, USER, SHELL: '/usr/bin/zsh', EDITOR: 'nvim', PATH: '/home/you/.local/bin:/usr/local/bin:/usr/bin:/bin' }
  /** what the last command line printed, for task checks */
  last: Result = { out: '', ok: true }

  constructor(root = startingTree()) {
    this.root = root
  }

  // ── paths ──────────────────────────────────────────────
  abs(p: string): string {
    if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1)
    const parts = (p.startsWith('/') ? p : this.cwd + '/' + p).split('/')
    const out: string[] = []
    for (const s of parts) {
      if (!s || s === '.') continue
      if (s === '..') out.pop()
      else out.push(s)
    }
    return '/' + out.join('/')
  }
  get(p: string): Node | undefined {
    let n: Node = this.root
    for (const s of this.abs(p).split('/').filter(Boolean)) {
      if (n.kind !== 'dir') return undefined
      n = n.items[s]
      if (!n) return undefined
    }
    return n
  }
  private parent(p: string): [Dir | undefined, string] {
    const a = this.abs(p)
    const i = a.lastIndexOf('/')
    const d = this.get(a.slice(0, i) || '/')
    return [d?.kind === 'dir' ? d : undefined, a.slice(i + 1)]
  }
  /** the prompt's short form of the current folder */
  get where() {
    return this.cwd === HOME ? '~' : this.cwd.startsWith(HOME + '/') ? '~' + this.cwd.slice(HOME.length) : this.cwd
  }

  // ── running ────────────────────────────────────────────
  run(line: string): Result {
    line = line.trim()
    if (!line) return (this.last = { out: '', ok: true })
    this.history.push(line)
    const outs: string[] = []
    let ok = true
    for (const { cmd, and } of splitChain(line)) {
      if (and && !ok) continue
      const r = this.pipeline(cmd)
      ok = r.ok
      if (r.out) outs.push(r.out.replace(/\n$/, ''))
    }
    return (this.last = { out: outs.join('\n'), ok })
  }

  private pipeline(line: string): Result {
    const stages = splitOutside(line, '|')
    let input: string | null = null
    let res: Result = { out: '', ok: true }
    for (let i = 0; i < stages.length; i++) {
      let words = tokenize(stages[i], this.vars)
      // > file and >> file
      let redirect: { path: string; append: boolean } | null = null
      const ri = words.findIndex((w) => w === '>' || w === '>>')
      if (ri >= 0) {
        if (!words[ri + 1]) return { out: 'zsh: parse error near `\\n\'', ok: false }
        redirect = { path: words[ri + 1].replace(QUOTED, ''), append: words[ri] === '>>' }
        words = words.slice(0, ri).concat(words.slice(ri + 2))
      }
      words = words.flatMap((w) => this.glob(w))
      res = this.exec(words, input)
      if (redirect) {
        const err = this.write(redirect.path, res.ok ? res.out : '', redirect.append)
        res = err ? { out: err, ok: false } : { out: res.ok ? '' : res.out, ok: res.ok }
      }
      input = res.out
    }
    return res
  }

  private glob(w: string): string[] {
    if (w.startsWith(QUOTED)) return [w.slice(1)]
    if (!w.includes('*') || w.includes('/')) return [w.replace(/^~(?=\/|$)/, HOME)]
    const d = this.get(this.cwd) as Dir
    const re = new RegExp('^' + w.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$')
    const hits = Object.keys(d.items).filter((n) => !n.startsWith('.') && re.test(n)).sort()
    return hits.length ? hits : [w]
  }

  private write(path: string, text: string, append: boolean): string | void {
    const [d, name] = this.parent(path)
    if (!d) return `zsh: no such file or directory: ${path}`
    const cur = d.items[name]
    if (cur?.kind === 'dir') return `zsh: is a directory: ${path}`
    const body = text && !text.endsWith('\n') ? text + '\n' : text
    d.items[name] = file(append && cur ? cur.text + body : body, cur?.mode ?? 0o644)
  }

  private read(p: string): string | Result {
    const n = this.get(p)
    if (!n) return { out: `${p}: No such file or directory`, ok: false }
    if (n.kind === 'dir') return { out: `${p}: Is a directory`, ok: false }
    return n.text
  }

  /** text from files named in args, or from the pipe */
  private gather(cmd: string, files: string[], input: string | null): string | Result {
    if (!files.length) return input ?? ''
    let all = ''
    for (const f of files) {
      const t = this.read(f)
      if (typeof t !== 'string') return { out: `${cmd}: ${t.out}`, ok: false }
      all += t
    }
    return all
  }

  private exec(words: string[], input: string | null): Result {
    const [name, ...args] = words
    if (!name) return { out: '', ok: true }
    const flags = new Set(args.filter((a) => /^-[a-zA-Z]+$/.test(a)).flatMap((a) => [...a.slice(1)]))
    const plain = args.filter((a) => !/^-[a-zA-Z]+$/.test(a))
    const ok = (out = ''): Result => ({ out, ok: true })
    const fail = (out: string): Result => ({ out, ok: false })
    const lines = (t: string) => t.replace(/\n$/, '').split('\n')

    if (name.startsWith('./') || name.startsWith('/') && this.get(name)?.kind === 'file') return this.script(name)

    // NAME=value on its own sets a shell variable
    const assign = name.match(/^([A-Za-z_]\w*)=(.*)$/)
    if (assign && !args.length) {
      this.vars[assign[1]] = assign[2]
      return ok()
    }

    switch (name) {
      case 'export':
        for (const a of args) {
          const m = a.match(/^([A-Za-z_]\w*)(?:=(.*))?$/)
          if (!m) return fail(`export: not valid in this context: ${a}`)
          if (m[2] !== undefined) this.vars[m[1]] = m[2]
          else this.vars[m[1]] ??= ''
        }
        return ok()
      case 'unset':
        args.forEach((a) => delete this.vars[a])
        return ok()
      case 'env':
        return ok(Object.entries(this.vars).map(([k, v]) => `${k}=${v}`).join('\n'))
      case 'tar':
        return this.tar(args)
      case 'pwd':
        return ok(this.cwd)
      case 'whoami':
        return ok(USER)
      case 'hostname':
        return ok('tuf')
      case 'date':
        return ok(new Date().toString().slice(0, 24))
      case 'echo':
        return ok(args.join(' '))
      case 'clear':
        return ok('\u000c')
      case 'history':
        return ok(this.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n'))
      case 'cd': {
        const target = plain[0] === '-' ? this.prev : this.abs(plain[0] ?? '~')
        const n = this.get(target)
        if (!n) return fail(`cd: no such file or directory: ${plain[0]}`)
        if (n.kind !== 'dir') return fail(`cd: not a directory: ${plain[0]}`)
        this.prev = this.cwd
        this.cwd = target
        return ok()
      }
      case 'ls': {
        const targets = plain.length ? plain : ['.']
        const show = (entries: [string, Node][]) =>
          flags.has('l')
            ? entries.map(([k, v]) => `${modeString(v)} ${USER} ${String(v.kind === 'file' ? v.text.length : 4096).padStart(5)} ${k}${v.kind === 'dir' ? '/' : ''}`).join('\n')
            : entries.map(([k, v]) => k + (v.kind === 'dir' ? '/' : '')).join('  ')
        const files: [string, Node][] = []
        const dirs: [string, Dir][] = []
        for (const t of targets) {
          const n = this.get(t)
          if (!n) return fail(`ls: cannot access '${t}': No such file or directory`)
          if (n.kind === 'dir') dirs.push([t, n])
          else files.push([t, n])
        }
        const out: string[] = files.length ? [show(files)] : []
        for (const [t, d] of dirs) {
          const entries = Object.entries(d.items)
            .filter(([k]) => flags.has('a') || !k.startsWith('.'))
            .sort(([a], [b]) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')))
          out.push((targets.length > 1 ? `${t}:\n` : '') + show(entries))
        }
        return ok(out.join('\n\n'))
      }
      case 'tree': {
        const n = this.get(plain[0] ?? '.')
        if (n?.kind !== 'dir') return fail('tree: not a folder')
        const out = [plain[0] ?? '.']
        const walk = (d: Dir, pre: string) => {
          const es = Object.entries(d.items).filter(([k]) => !k.startsWith('.'))
          es.forEach(([k, v], i) => {
            const last = i === es.length - 1
            out.push(pre + (last ? '└── ' : '├── ') + k)
            if (v.kind === 'dir') walk(v, pre + (last ? '    ' : '│   '))
          })
        }
        walk(n, '')
        return ok(out.join('\n'))
      }
      case 'cat': {
        const t = this.gather('cat', plain, input)
        return typeof t === 'string' ? ok(t.replace(/\n$/, '')) : t
      }
      case 'head':
      case 'tail': {
        const ni = args.indexOf('-n')
        const n = ni >= 0 ? +args[ni + 1] : 10
        const files = plain.filter((a) => !(ni >= 0 && args.indexOf(a) === ni + 1) && a !== '-n')
        const t = this.gather(name, files, input)
        if (typeof t !== 'string') return t
        const ls = lines(t)
        return ok((name === 'head' ? ls.slice(0, n) : ls.slice(-n)).join('\n'))
      }
      case 'wc': {
        const t = this.gather('wc', plain, input)
        if (typeof t !== 'string') return t
        const l = t ? lines(t).length : 0
        const w = t.split(/\s+/).filter(Boolean).length
        if (flags.has('l')) return ok(String(l))
        if (flags.has('w')) return ok(String(w))
        if (flags.has('c')) return ok(String(t.length))
        return ok(`${l} ${w} ${t.length}`)
      }
      case 'grep': {
        const [pat, ...files] = plain
        if (pat === undefined) return fail('usage: grep [-inrvc] pattern [file...]')
        let re: RegExp
        try {
          re = new RegExp(pat, flags.has('i') ? 'i' : '')
        } catch {
          return fail(`grep: invalid pattern: ${pat}`)
        }
        const sources: [string, string][] = []
        if (flags.has('r')) {
          const walk = (p: string) => {
            const n = this.get(p)
            if (n?.kind === 'file') sources.push([p.replace(/^\.\//, ''), n.text])
            else if (n?.kind === 'dir') Object.keys(n.items).filter((k) => !k.startsWith('.')).forEach((k) => walk(p === '.' ? k : p + '/' + k))
          }
          walk(files[0] ?? '.')
        } else if (files.length) {
          for (const f of files) {
            const t = this.read(f)
            if (typeof t !== 'string') return fail(`grep: ${t.out}`)
            sources.push([f, t])
          }
        } else sources.push(['', input ?? ''])
        const many = sources.length > 1 || flags.has('r')
        const out: string[] = []
        let count = 0
        for (const [f, t] of sources) {
          lines(t).forEach((l, i) => {
            if (re.test(l) === flags.has('v')) return
            count++
            out.push((many ? f + ':' : '') + (flags.has('n') ? i + 1 + ':' : '') + l)
          })
        }
        if (flags.has('c')) return ok(String(count))
        return count ? ok(out.join('\n')) : { out: '', ok: false }
      }
      case 'sort': {
        const t = this.gather('sort', plain, input)
        if (typeof t !== 'string') return t
        let ls = lines(t)
        ls = flags.has('n') ? ls.sort((a, b) => parseFloat(a) - parseFloat(b)) : ls.sort()
        if (flags.has('r')) ls.reverse()
        if (flags.has('u')) ls = ls.filter((l, i) => l !== ls[i - 1])
        return ok(ls.join('\n'))
      }
      case 'uniq': {
        const t = this.gather('uniq', plain, input)
        if (typeof t !== 'string') return t
        const out: [string, number][] = []
        for (const l of lines(t)) {
          if (out.length && out[out.length - 1][0] === l) out[out.length - 1][1]++
          else out.push([l, 1])
        }
        return ok(out.map(([l, n]) => (flags.has('c') ? `${String(n).padStart(7)} ${l}` : l)).join('\n'))
      }
      case 'mkdir': {
        for (const p of plain) {
          if (flags.has('p')) {
            let cur = '/'
            for (const s of this.abs(p).split('/').filter(Boolean)) {
              cur = this.abs(cur + '/' + s)
              const n = this.get(cur)
              if (!n) {
                const [d, nm] = this.parent(cur)
                d!.items[nm] = dir()
              } else if (n.kind !== 'dir') return fail(`mkdir: ${p}: Not a directory`)
            }
            continue
          }
          const [d, nm] = this.parent(p)
          if (!d) return fail(`mkdir: cannot create directory '${p}': No such file or directory`)
          if (d.items[nm]) return fail(`mkdir: cannot create directory '${p}': File exists`)
          d.items[nm] = dir()
        }
        return plain.length ? ok() : fail('mkdir: missing operand')
      }
      case 'touch': {
        for (const p of plain) {
          const [d, nm] = this.parent(p)
          if (!d) return fail(`touch: cannot touch '${p}': No such file or directory`)
          d.items[nm] ??= file('')
        }
        return plain.length ? ok() : fail('touch: missing file operand')
      }
      case 'rm':
      case 'rmdir': {
        if (!plain.length) return fail(`${name}: missing operand`)
        for (const p of plain) {
          const [d, nm] = this.parent(p)
          const n = d?.items[nm]
          if (!n) {
            if (flags.has('f')) continue
            return fail(`${name}: cannot remove '${p}': No such file or directory`)
          }
          if (this.abs(p) === '/' || this.abs(p) === HOME) return fail(`${name}: refusing to remove '${p}' in a game`)
          if (n.kind === 'dir') {
            if (name === 'rmdir' && Object.keys(n.items).length) return fail(`rmdir: failed to remove '${p}': Directory not empty`)
            if (name === 'rm' && !flags.has('r')) return fail(`rm: cannot remove '${p}': Is a directory`)
          } else if (name === 'rmdir') return fail(`rmdir: failed to remove '${p}': Not a directory`)
          delete d!.items[nm]
        }
        return ok()
      }
      case 'cp':
      case 'mv': {
        if (plain.length < 2) return fail(`${name}: missing destination file operand`)
        const dest = plain[plain.length - 1]
        const destNode = this.get(dest)
        for (const src of plain.slice(0, -1)) {
          const [sd, sn] = this.parent(src)
          const n = sd?.items[sn]
          if (!n) return fail(`${name}: cannot stat '${src}': No such file or directory`)
          if (n.kind === 'dir' && name === 'cp' && !flags.has('r')) return fail(`cp: -r not specified; omitting directory '${src}'`)
          const target = destNode?.kind === 'dir' ? this.abs(dest) + '/' + sn : dest
          if (this.abs(target).startsWith(this.abs(src) + '/')) return fail(`${name}: cannot move '${src}' into itself`)
          const [td, tn] = this.parent(target)
          if (!td) return fail(`${name}: cannot create '${dest}': No such file or directory`)
          td.items[tn] = name === 'cp' ? structuredClone(n) : n
          if (name === 'mv' && !(td === sd && tn === sn)) delete sd!.items[sn]
        }
        return ok()
      }
      case 'find': {
        const start = plain[0] && !plain[0].startsWith('-') ? plain[0] : '.'
        const ni = args.indexOf('-name')
        const typeI = args.indexOf('-type')
        const pat = ni >= 0 ? args[ni + 1] : '*'
        const re = new RegExp('^' + pat.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$')
        const want = typeI >= 0 ? args[typeI + 1] : ''
        const out: string[] = []
        const walk = (p: string, n: Node, nm: string) => {
          if (re.test(nm) && (!want || (want === 'd') === (n.kind === 'dir'))) out.push(p)
          if (n.kind === 'dir') for (const [k, v] of Object.entries(n.items)) walk(p + '/' + k, v, k)
        }
        const n = this.get(start)
        if (!n) return fail(`find: '${start}': No such file or directory`)
        walk(start, n, start.split('/').pop()!)
        return ok(out.join('\n'))
      }
      case 'chmod': {
        const [how, ...files] = args
        if (!files.length) return fail('chmod: missing operand')
        for (const p of files) {
          const n = this.get(p)
          if (!n) return fail(`chmod: cannot access '${p}': No such file or directory`)
          if (/^[0-7]{3}$/.test(how)) n.mode = parseInt(how, 8)
          else {
            const m = how.match(/^([ugoa]*)([+-])([rwx]+)$/)
            if (!m) return fail(`chmod: invalid mode: '${how}'`)
            const who = m[1] || 'a'
            let bits = 0
            for (const c of m[3]) bits |= c === 'r' ? 4 : c === 'w' ? 2 : 1
            let mask = 0
            if (who.includes('u') || who.includes('a')) mask |= bits << 6
            if (who.includes('g') || who.includes('a')) mask |= bits << 3
            if (who.includes('o') || who.includes('a')) mask |= bits
            n.mode = m[2] === '+' ? n.mode | mask : n.mode & ~mask
          }
        }
        return ok()
      }
      case 'ps':
        return ok(['    PID CMD', ...this.procs.map((p) => `${String(p.pid).padStart(7)} ${p.cmd}`)].join('\n'))
      case 'kill': {
        const pid = +plain[0]
        const i = this.procs.findIndex((p) => p.pid === pid)
        if (i < 0) return fail(`kill: (${plain[0]}) - No such process`)
        if (pid === 1 || pid === 812) return fail(`kill: (${pid}) - Operation not permitted`)
        this.procs.splice(i, 1)
        return ok()
      }
      case 'df':
        return ok('Filesystem      Size  Used Avail Use% Mounted on\n/dev/nvme0n1p2  468G  301G  144G  68% /\n/dev/zram0       16G  2.9G   13G  19% [SWAP]')
      case 'free':
        return ok('               total        used        free      shared  buff/cache   available\nMem:            31Gi       9.2Gi        14Gi       1.1Gi       8.1Gi        21Gi\nSwap:           15Gi       0.9Gi        14Gi')
      case 'uname':
        return ok(flags.has('a') ? 'Linux tuf 7.0.0-44-generic #44-Ubuntu SMP x86_64 GNU/Linux' : flags.has('r') ? '7.0.0-44-generic' : 'Linux')
      case 'which':
        if (!plain.length) return fail('which: missing command name')
        return plain.every((p) => COMMANDS.includes(p))
          ? ok(plain.map((p) => `/usr/bin/${p}`).join('\n'))
          : fail(plain.map((p) => (COMMANDS.includes(p) ? `/usr/bin/${p}` : `${p} not found`)).join('\n'))
      case 'sudo':
        return fail(`${USER} is not in the sudoers file. This incident will be reported.\n(no root here: this shell is a sandbox)`)
      case 'man':
      case 'help':
        return ok(plain[0] && HELP[plain[0]] ? `${plain[0]}: ${HELP[plain[0]]}` : 'Commands here: ' + COMMANDS.join(' '))
    }
    return fail(`zsh: command not found: ${name}`)
  }

  /**
   * tar with c (create), t (list) or x (extract), f and the archive name; z and v are accepted.
   * shortcut: the archive is the folder tree as JSON inside a file, not a real tarball.
   */
  private tar(args: string[]): Result {
    const spec = (args[0] ?? '').replace(/^-/, '')
    const [archive, ...paths] = args.slice(1)
    const mode = ['c', 't', 'x'].find((m) => spec.includes(m))
    if (!mode || !spec.includes('f') || !archive) return { out: 'tar: use -czf out.tar.gz folder, -tzf file or -xzf file', ok: false }
    if (mode === 'c') {
      if (!paths.length) return { out: 'tar: Cowardly refusing to create an empty archive', ok: false }
      const entries: Record<string, Node> = {}
      for (const p of paths) {
        const n = this.get(p)
        if (!n) return { out: `tar: ${p}: Cannot stat: No such file or directory`, ok: false }
        entries[p.replace(/\/$/, '')] = structuredClone(n)
      }
      const err = this.write(archive, TAR + JSON.stringify(entries), false)
      return err ? { out: err, ok: false } : { out: '', ok: true }
    }
    const t = this.read(archive)
    if (typeof t !== 'string') return { out: `tar: ${t.out}`, ok: false }
    if (!t.startsWith(TAR)) return { out: `tar: ${archive}: not an archive`, ok: false }
    const entries: Record<string, Node> = JSON.parse(t.slice(TAR.length))
    if (mode === 't') {
      const out: string[] = []
      const walk = (p: string, n: Node) => {
        out.push(p + (n.kind === 'dir' ? '/' : ''))
        if (n.kind === 'dir') Object.entries(n.items).forEach(([k, v]) => walk(p + '/' + k, v))
      }
      Object.entries(entries).forEach(([k, v]) => walk(k, v))
      return { out: out.join('\n'), ok: true }
    }
    for (const [p, n] of Object.entries(entries)) {
      const [d, nm] = this.parent(p)
      if (!d) return { out: `tar: ${p}: Cannot open: No such file or directory`, ok: false }
      d.items[nm] = structuredClone(n)
    }
    return { out: '', ok: true }
  }

  private script(p: string): Result {
    const n = this.get(p)
    if (!n) return { out: `zsh: no such file or directory: ${p}`, ok: false }
    if (n.kind === 'dir') return { out: `zsh: permission denied: ${p}`, ok: false }
    if (!(n.mode & 0o100)) return { out: `zsh: permission denied: ${p}`, ok: false }
    const out: string[] = []
    for (const l of n.text.split('\n')) {
      if (!l.trim() || l.startsWith('#')) continue
      const r = this.pipeline(l.replace(/\$0/g, p))
      if (r.out) out.push(r.out)
    }
    return { out: out.join('\n'), ok: true }
  }
}

export const HELP: Record<string, string> = {
  pwd: 'print the folder you are in',
  ls: 'list a folder; -a shows hidden files, -l shows details',
  cd: 'change folder; cd .. goes up, cd ~ goes home, cd - goes back',
  cat: 'print files',
  head: 'first lines of a file; -n 3 for three',
  tail: 'last lines of a file; -n 3 for three',
  wc: 'count lines (-l), words (-w) or characters (-c)',
  grep: 'lines that match a pattern; -i any case, -n line numbers, -v the rest, -c count, -r every file below',
  find: 'files by name below a folder: find . -name "*.log"',
  mkdir: 'make a folder; -p makes the parents too',
  touch: 'make an empty file',
  cp: 'copy; -r for folders',
  mv: 'move or rename',
  rm: 'delete; -r for folders. There is no bin',
  sort: 'sort lines; -r reversed, -n by number, -u unique',
  uniq: 'drop repeated neighbour lines; -c counts them (sort first)',
  chmod: 'change permissions: chmod +x file makes it runnable',
  ps: 'running processes',
  kill: 'stop a process by its PID',
  echo: 'print text; with > file it writes the file',
  export: 'set a variable for this shell and the programs it starts: export NAME=value',
  env: 'every variable that is set',
  tar: 'pack folders into one file (-czf out.tar.gz folder), list it (-tzf) or unpack it (-xzf)',
}
const COMMANDS = ['pwd', 'ls', 'cd', 'tree', 'cat', 'head', 'tail', 'wc', 'grep', 'find', 'sort', 'uniq', 'echo', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'rmdir', 'chmod', 'ps', 'kill', 'df', 'free', 'uname', 'whoami', 'hostname', 'date', 'history', 'which', 'man', 'clear', 'env', 'export', 'unset', 'tar']
export { COMMANDS }

function modeString(n: Node) {
  const bits = 'rwxrwxrwx'
  let s = n.kind === 'dir' ? 'd' : '-'
  for (let i = 0; i < 9; i++) s += n.mode & (1 << (8 - i)) ? bits[i] : '-'
  return s
}

/** split on && and ; outside quotes */
function splitChain(line: string): { cmd: string; and: boolean }[] {
  const out: { cmd: string; and: boolean }[] = []
  let cur = ''
  let q = ''
  let and = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === q) q = ''
      cur += c
    } else if (c === '"' || c === "'") {
      q = c
      cur += c
    } else if (c === ';' || (c === '&' && line[i + 1] === '&')) {
      out.push({ cmd: cur, and })
      and = c === '&'
      if (c === '&') i++
      cur = ''
    } else cur += c
  }
  out.push({ cmd: cur, and })
  return out.filter((x) => x.cmd.trim())
}

function splitOutside(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = ''
  for (const c of line) {
    if (q) {
      if (c === q) q = ''
      cur += c
    } else if (c === '"' || c === "'") {
      q = c
      cur += c
    } else if (c === sep) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  out.push(cur)
  return out
}

/** marks a word that had quotes, so it is not globbed or read as a redirect */
const QUOTED = '\u0000'
const TAR = 'TAR1\n'

/** words, with quotes removed; > and >> become their own words */
export function tokenize(s: string, vars: Record<string, string> = {}): string[] {
  const out: string[] = []
  // $NAME or ${NAME} at i; returns [value, last index used]
  const expand = (i: number): [string, number] => {
    const m = s.slice(i + 1).match(/^\{(\w+)\}|^([A-Za-z_]\w*)/)
    if (!m) return ['$', i]
    return [vars[m[1] ?? m[2]] ?? '', i + m[0].length]
  }
  let cur = ''
  let q = ''
  let has = false
  const push = () => {
    if (cur || has) out.push(has ? QUOTED + cur : cur)
    cur = ''
    has = false
  }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '$' && q !== "'") {
      const [v, end] = expand(i)
      cur += v
      if (end > i) has ||= !!q
      i = end
    } else if (q) {
      if (c === q) q = ''
      else cur += c
    } else if (c === '"' || c === "'") {
      q = c
      has = true
    } else if (c === ' ' || c === '\t') {
      push()
    } else if (c === '>') {
      push()
      if (s[i + 1] === '>') {
        out.push('>>')
        i++
      } else out.push('>')
    } else cur += c
  }
  push()
  return out
}
