/**
 * A small Vim for the Learn page: enough of normal, insert, visual, search and : command modes to
 * practise the keys in shortcut.md. Keys go in one at a time through key(); named keys are
 * 'Escape', 'Enter', 'Backspace', 'Tab' and 'C-x' for Ctrl+x.
 *
 * shortcut: no Ctrl+V block mode, no tags (it/at), no registers other than the unnamed one and
 * macros; add them if a stage ever needs them.
 */

export type Mode = 'normal' | 'insert' | 'visual' | 'vline' | 'cmd' | 'search'

type Snap = { lines: string[]; row: number; col: number }
/** A range to operate on: flat offsets [a, b) or whole rows [r1, r2]. */
type Range = { a: number; b: number; lines?: false } | { r1: number; r2: number; lines: true }
type Motion = { off: number; lines?: boolean; incl?: boolean } | null

const SW = '  ' // shiftwidth used by > and <
const HALF = 10 // lines moved by Ctrl+D / Ctrl+U

const cls = (ch: string | undefined, big = false) =>
  ch === undefined || ch === ' ' || ch === '\t' || ch === '\n' ? 0 : big || /\w/.test(ch) ? 1 : 2

const PAIRS: Record<string, [string, string]> = {
  '(': ['(', ')'], ')': ['(', ')'], b: ['(', ')'],
  '{': ['{', '}'], '}': ['{', '}'], B: ['{', '}'],
  '[': ['[', ']'], ']': ['[', ']'],
  '<': ['<', '>'], '>': ['<', '>'],
}

export class Vim {
  lines: string[]
  row = 0
  col = 0
  mode: Mode = 'normal'
  /** text typed after : or / */
  cmdline = ''
  msg = ''
  /** every key pressed, for scoring */
  keys = 0

  private want = 0
  private pending: string[] = []
  private reg = { text: '', lines: false }
  private undos: Snap[] = []
  private redos: Snap[] = []
  private anchor = { row: 0, col: 0 }
  private lastFind: [string, string] | null = null
  private search: { re: RegExp; back: boolean } | null = null
  private dot: string[] = []
  private dotRec: string[] | null = null
  private macros: Record<string, string[]> = {}
  private recording: string | null = null
  private macroBuf: string[] = []
  private lastMacro = ''
  private depth = 0
  private searchBack = false

  constructor(text: string, row = 0, col = 0) {
    this.lines = text.split('\n')
    this.row = row
    this.col = col
  }

  get text() {
    return this.lines.join('\n')
  }
  get pendingKeys() {
    return this.pending.join('')
  }
  get recordingMacro() {
    return this.recording
  }
  /** visual selection as [startRow, startCol, endRow, endCol] (inclusive), or null */
  get selection(): [number, number, number, number] | null {
    if (this.mode !== 'visual' && this.mode !== 'vline') return null
    let a = this.off(this.anchor.row, this.anchor.col)
    let b = this.off(this.row, this.col)
    if (a > b) [a, b] = [b, a]
    const [r1, c1] = this.pos(a)
    const [r2, c2] = this.pos(b)
    return this.mode === 'vline' ? [r1, 0, r2, Infinity] : [r1, c1, r2, c2]
  }

  // ── positions ──────────────────────────────────────────
  private off(row: number, col: number) {
    let o = 0
    for (let r = 0; r < row; r++) o += this.lines[r].length + 1
    return o + col
  }
  private pos(off: number): [number, number] {
    let r = 0
    while (r < this.lines.length - 1 && off > this.lines[r].length) {
      off -= this.lines[r].length + 1
      r++
    }
    return [r, Math.min(off, this.lines[r].length)]
  }
  private moveTo(off: number) {
    ;[this.row, this.col] = this.pos(off)
    this.clamp()
    this.want = this.col
  }
  /** keep the cursor on a character, as normal mode does */
  private clamp() {
    this.row = Math.max(0, Math.min(this.row, this.lines.length - 1))
    const len = this.lines[this.row].length
    const max = this.mode === 'insert' ? len : Math.max(0, len - 1)
    this.col = Math.max(0, Math.min(this.col, max))
  }
  private firstNonBlank(row: number) {
    const m = this.lines[row].match(/^\s*/)
    return Math.min(m ? m[0].length : 0, Math.max(0, this.lines[row].length - 1))
  }
  private setText(text: string) {
    this.lines = text.split('\n')
  }
  private snap() {
    this.undos.push({ lines: [...this.lines], row: this.row, col: this.col })
    this.redos = []
  }

  // ── input ──────────────────────────────────────────────
  key(k: string) {
    this.keys++
    this.feed(k)
  }

  private feed(k: string) {
    if (this.recording && this.mode === 'normal' && !this.pending.length && k === 'q') {
      this.macros[this.recording] = this.macroBuf
      this.recording = null
      this.msg = ''
      return
    }
    if (this.recording) this.macroBuf.push(k)
    if (this.dotRec && this.mode === 'insert') this.dotRec.push(k)

    switch (this.mode) {
      case 'insert':
        return this.insertKey(k)
      case 'cmd':
      case 'search':
        return this.lineKey(k)
      default:
        return this.normalKey(k)
    }
  }

  private insertKey(k: string) {
    const line = this.lines[this.row]
    if (k === 'Escape') {
      this.mode = 'normal'
      this.col = Math.max(0, this.col - 1)
      this.clamp()
      this.want = this.col
      if (this.dotRec) {
        this.dot = this.dotRec
        this.dotRec = null
      }
    } else if (k === 'Backspace') {
      if (this.col > 0) {
        this.lines[this.row] = line.slice(0, this.col - 1) + line.slice(this.col)
        this.col--
      } else if (this.row > 0) {
        const prev = this.lines[this.row - 1]
        this.lines.splice(this.row - 1, 2, prev + line)
        this.row--
        this.col = prev.length
      }
    } else if (k === 'Enter') {
      const indent = line.match(/^\s*/)![0]
      this.lines.splice(this.row, 1, line.slice(0, this.col), indent + line.slice(this.col).trimStart())
      this.row++
      this.col = indent.length
    } else {
      if (k !== 'Tab' && k.length !== 1) return // other named keys do nothing here
      const ch = k === 'Tab' ? SW : k
      this.lines[this.row] = line.slice(0, this.col) + ch + line.slice(this.col)
      this.col += ch.length
    }
  }

  private lineKey(k: string) {
    if (k === 'Escape') {
      this.mode = 'normal'
      this.cmdline = ''
    } else if (k === 'Backspace') {
      if (!this.cmdline) this.mode = 'normal'
      this.cmdline = this.cmdline.slice(0, -1)
    } else if (k === 'Enter') {
      const line = this.cmdline
      const wasSearch = this.mode === 'search'
      this.mode = 'normal'
      this.cmdline = ''
      if (wasSearch) {
        try {
          if (line) this.search = { re: new RegExp(toJsRegex(line), 'g'), back: this.searchBack }
        } catch {
          return void (this.msg = 'Invalid pattern')
        }
        this.jumpSearch(false, 1)
      } else this.ex(line)
    } else if (k.length === 1) this.cmdline += k
  }

  private normalKey(k: string) {
    this.msg = ''
    const p = [...this.pending, k]
    const res = this.parse(p)
    if (res === 'more') {
      this.pending = p
      return
    }
    this.pending = []
    if (res === 'bad') return
    res()
  }

  // ── normal mode grammar ────────────────────────────────
  /** 'more' = wait for keys, 'bad' = drop them, else a function that runs the command */
  private parse(p: string[]): 'more' | 'bad' | (() => void) {
    let i = 0
    let count = ''
    while (i < p.length && /[0-9]/.test(p[i]) && !(p[i] === '0' && !count)) count += p[i++]
    if (i >= p.length) return 'more'
    const n = count ? +count : 1
    const has = !!count
    const k = p[i]
    const rest = p.slice(i + 1)
    const visual = this.mode === 'visual' || this.mode === 'vline'

    if (visual) {
      const vop = this.visualOp(k, rest)
      if (vop) return vop
    }

    // operators
    const op = k === 'g' && (rest[0] === 'U' || rest[0] === 'u' || rest[0] === '~') ? 'g' + rest[0] : 'dcy<>'.includes(k) ? k : ''
    if (op && !visual) {
      const after = op.length === 2 ? rest.slice(1) : rest
      if (!after.length) return 'more'
      let j = 0
      let c2 = ''
      while (j < after.length && /[0-9]/.test(after[j]) && !(after[j] === '0' && !c2)) c2 += after[j++]
      if (j >= after.length) return 'more'
      const total = n * (c2 ? +c2 : 1)
      const t = after.slice(j)
      // dd, cc, yy, >>, <<, gUU
      if (t[0] === op.at(-1)) {
        return () => this.applyOp(op, { r1: this.row, r2: Math.min(this.lines.length - 1, this.row + total - 1), lines: true }, p)
      }
      if (t[0] === 'i' || t[0] === 'a') {
        if (t.length < 2) return 'more'
        const r = this.textObject(t[0], t[1])
        return r ? () => this.applyOp(op, r, p) : 'bad'
      }
      const m = this.motion(t, total, op)
      if (m === 'more' || m === 'bad') return m
      return () => {
        const target = m()
        if (!target) return
        this.applyOp(op, this.rangeTo(target), p)
      }
    }

    const m = this.motion([k, ...rest], n, '')
    if (m !== 'bad') {
      if (m === 'more') return 'more'
      return () => {
        const target = m()
        if (!target) return
        const [r, c] = this.pos(target.off)
        this.row = r
        this.col = c
        this.clamp()
        if (k !== 'j' && k !== 'k' && k !== '$') this.want = this.col
      }
    }

    // simple commands
    const change = (fn: () => void) => () => {
      this.snap()
      fn()
      this.dot = p
    }
    const enterInsert = (fn: () => void) => () => {
      this.snap()
      fn()
      this.mode = 'insert'
      this.dotRec = [...p]
    }
    switch (k) {
      case 'i': return enterInsert(() => {})
      case 'a': return enterInsert(() => this.lines[this.row].length && this.col++)
      case 'I': return enterInsert(() => (this.col = this.lines[this.row].match(/^\s*/)![0].length))
      case 'A': return enterInsert(() => (this.col = this.lines[this.row].length))
      case 'o':
      case 'O':
        return enterInsert(() => {
          const indent = this.lines[this.row].match(/^\s*/)![0]
          const at = k === 'o' ? this.row + 1 : this.row
          this.lines.splice(at, 0, indent)
          this.row = at
          this.col = indent.length
        })
      case 'x': return this.alias(p, [...(has ? [String(n)] : []), 'd', 'l'])
      case 'X': return this.alias(p, [...(has ? [String(n)] : []), 'd', 'h'])
      case 'D': return this.alias(p, ['d', '$'])
      case 'C': return this.alias(p, ['c', '$'])
      case 's': return this.alias(p, [...(has ? [String(n)] : []), 'c', 'l'])
      case 'S': return this.alias(p, ['c', 'c'])
      case 'Y': return this.alias(p, ['y', 'y'])
      case 'p':
      case 'P':
        return change(() => this.put(k === 'P', n))
      case 'J':
        return change(() => {
          for (let t = 0; t < Math.max(1, n - (has ? 1 : 0)) && this.row < this.lines.length - 1; t++) {
            const a = this.lines[this.row].replace(/\s+$/, '')
            const b = this.lines[this.row + 1].trimStart()
            this.lines.splice(this.row, 2, b ? a + ' ' + b : a)
            this.col = a.length
          }
        })
      case 'r':
        if (!rest.length) return 'more'
        return change(() => {
          const line = this.lines[this.row]
          if (this.col + n > line.length) return
          this.lines[this.row] = line.slice(0, this.col) + rest[0].repeat(n) + line.slice(this.col + n)
          this.col += n - 1
        })
      case '~':
        return change(() => {
          const line = this.lines[this.row]
          const end = Math.min(line.length, this.col + n)
          this.lines[this.row] = line.slice(0, this.col) + swapCase(line.slice(this.col, end)) + line.slice(end)
          this.col = Math.min(end, line.length - 1)
        })
      case 'u':
        return () => {
          for (let t = 0; t < n; t++) this.restore(this.undos, this.redos)
        }
      case 'C-r':
        return () => {
          for (let t = 0; t < n; t++) this.restore(this.redos, this.undos)
        }
      case '.':
        return () => {
          const keys = this.dot
          if (!keys.length) return
          for (let t = 0; t < n; t++) keys.forEach((x) => this.feed(x))
          this.dot = keys
        }
      case 'q':
        if (!rest.length) return 'more'
        return /[a-z]/.test(rest[0])
          ? () => {
              this.recording = rest[0]
              this.macroBuf = []
              this.msg = 'recording @' + rest[0]
            }
          : 'bad'
      case '@':
        if (!rest.length) return 'more'
        return () => {
          const r = rest[0] === '@' ? this.lastMacro : rest[0]
          const keys = this.macros[r]
          if (!keys || this.depth > 20) return
          this.lastMacro = r
          this.depth++
          for (let t = 0; t < n; t++) keys.forEach((x) => this.feed(x))
          this.depth--
        }
      case ':':
      case '/':
      case '?':
        return () => {
          this.mode = k === ':' ? 'cmd' : 'search'
          this.searchBack = k === '?'
          this.cmdline = ''
        }
      case 'v':
      case 'V':
        return () => {
          const target = k === 'v' ? 'visual' : 'vline'
          if (this.mode === target) this.mode = 'normal'
          else {
            if (this.mode === 'normal') this.anchor = { row: this.row, col: this.col }
            this.mode = target
          }
        }
      case 'Escape':
        return () => {
          if (this.mode !== 'normal') this.mode = 'normal'
          this.clamp()
        }
      case 'z':
        return rest.length ? () => {} : 'more' // zz zt zb: no scrolling here
    }
    return 'bad'
  }

  /** x, D, C and friends run as their longer form, but . repeats the short keys */
  private alias(typed: string[], long: string[]): 'more' | 'bad' | (() => void) {
    const r = this.parse(long)
    if (typeof r !== 'function') return r
    return () => {
      r()
      if (this.mode === 'insert') this.dotRec = [...typed]
      else this.dot = typed
    }
  }

  private visualOp(k: string, rest: string[]): 'more' | (() => void) | null {
    const sel = (): Range => {
      let a = this.off(this.anchor.row, this.anchor.col)
      let b = this.off(this.row, this.col)
      if (a > b) [a, b] = [b, a]
      if (this.mode === 'vline') return { r1: this.pos(a)[0], r2: this.pos(b)[0], lines: true }
      return { a, b: b + 1 }
    }
    const run = (op: string) => () => {
      const r = sel()
      this.mode = 'normal'
      this.applyOp(op, r, [])
    }
    if (k === 'o')
      return () => {
        const { row, col } = this
        ;[this.row, this.col] = [this.anchor.row, this.anchor.col]
        this.anchor = { row, col }
      }
    if (k === 'd' || k === 'x') return run('d')
    if (k === 'p')
      return () => {
        const keep = { ...this.reg }
        const r = sel()
        run('d')()
        this.reg = keep
        // deleting at the end of a line or file leaves the cursor one short of where the text was
        const after = r.lines ? this.row < r.r1 : this.off(this.row, this.col) < r.a
        this.put(!after, 1) // one undo step: the delete took the snapshot
      }
    if (k === 'y' || k === 'c' || k === '>' || k === '<') return run(k)
    if (k === 'U') return run('gU')
    if (k === 'u') return run('gu')
    if (k === '~') return run('g~')
    if (k === 'i' || k === 'a') {
      if (!rest.length) return 'more'
      return () => {
        const r = this.textObject(k, rest[0])
        if (!r) return
        if (r.lines) {
          this.mode = 'vline'
          this.anchor = { row: r.r1, col: 0 }
          this.row = r.r2
        } else {
          ;[this.anchor.row, this.anchor.col] = this.pos(r.a)
          ;[this.row, this.col] = this.pos(r.b - 1)
        }
      }
    }
    if (k === ':')
      return () => {
        this.mode = 'cmd'
        this.cmdline = "'<,'>"
      }
    return null
  }

  // ── motions ────────────────────────────────────────────
  /** returns 'bad' if k is not a motion */
  private motion(p: string[], n: number, op: string): 'more' | 'bad' | (() => Motion) {
    const k = p[0]
    const lineStart = (r: number) => this.off(r, 0)
    const rowMotion = (r: number, col?: number) => {
      r = Math.max(0, Math.min(this.lines.length - 1, r))
      const c = col ?? Math.min(this.want, Math.max(0, this.lines[r].length - 1))
      return { off: lineStart(r) + c, lines: true }
    }
    // read text and cursor when the motion runs, not when it is parsed (dot and macros replay later)
    const at = () => ({ s: this.text, here: this.off(this.row, this.col) })
    switch (k) {
      case 'h': return () => ({ off: at().here - Math.min(n, this.col) })
      case 'l': return () => ({ off: at().here + Math.max(0, Math.min(n, this.lines[this.row].length - this.col - (op ? 0 : 1))) })
      case 'j': return () => (this.row + n < this.lines.length || op ? rowMotion(this.row + n) : null)
      case 'k': return () => (this.row - n >= 0 || op ? rowMotion(this.row - n) : null)
      case '0': return () => ({ off: lineStart(this.row) })
      case '^': return () => ({ off: lineStart(this.row) + this.firstNonBlank(this.row) })
      case '$':
        return () => {
          const r = Math.min(this.lines.length - 1, this.row + n - 1)
          this.want = Infinity
          return { off: lineStart(r) + Math.max(0, this.lines[r].length - 1), incl: true }
        }
      case 'G': return () => rowMotion(n > 1 ? n - 1 : this.lines.length - 1, this.firstNonBlank(Math.min(this.lines.length - 1, n > 1 ? n - 1 : this.lines.length - 1)))
      case 'g':
        if (p.length < 2) return 'more'
        if (p[1] === 'g') return () => rowMotion(n - 1, this.firstNonBlank(Math.min(this.lines.length - 1, n - 1)))
        return 'bad'
      case 'w': case 'W':
        return () => {
          const { s, here } = at()
          // cw on a word changes to its end, like ce
          if (op === 'c' && cls(s[here]) !== 0) {
            let e = here - 1
            for (let t = 0; t < n; t++) e = wordEnd(s, e, k === 'W')
            return { off: e, incl: true }
          }
          let o = here
          for (let t = 0; t < n; t++) o = wordFwd(s, o, k === 'W')
          // dw on the last word of a line stops at the line end
          if (op && this.pos(o)[0] > this.row) {
            const endRow = this.pos(Math.max(here, o - 1))[0]
            return { off: lineStart(endRow) + this.lines[endRow].length }
          }
          return { off: o }
        }
      case 'b': case 'B':
        return () => {
          let { s, here: o } = at()
          for (let t = 0; t < n; t++) o = wordBack(s, o, k === 'B')
          return { off: o }
        }
      case 'e': case 'E':
        return () => {
          let { s, here: o } = at()
          for (let t = 0; t < n; t++) o = wordEnd(s, o, k === 'E')
          return { off: o, incl: true }
        }
      case 'f': case 'F': case 't': case 'T':
        if (p.length < 2) return 'more'
        return () => {
          this.lastFind = [k, p[1]]
          return this.find(k, p[1], n)
        }
      case ';': case ',':
        return () => {
          if (!this.lastFind) return null
          const [f, ch] = this.lastFind
          const flip: Record<string, string> = { f: 'F', F: 'f', t: 'T', T: 't' }
          return this.find(k === ';' ? f : flip[f], ch, n, true)
        }
      case '}': case '{':
        return () => {
          let r = this.row
          const dir = k === '}' ? 1 : -1
          for (let t = 0; t < n; t++) {
            r += dir
            while (r > 0 && r < this.lines.length - 1 && this.lines[r].trim() !== '') r += dir
          }
          r = Math.max(0, Math.min(this.lines.length - 1, r))
          const atEnd = dir > 0 && r === this.lines.length - 1 && this.lines[r].trim() !== ''
          return { off: lineStart(r) + (atEnd ? Math.max(0, this.lines[r].length - (op ? 0 : 1)) : 0) }
        }
      case '%':
        return () => {
          const line = this.lines[this.row]
          let c = this.col
          while (c < line.length && !'(){}[]'.includes(line[c])) c++
          if (c >= line.length) return null
          const m = matchPair(this.text, lineStart(this.row) + c)
          return m < 0 ? null : { off: m, incl: true }
        }
      case 'n': case 'N':
        return () => this.searchMotion(k === 'N', n)
      case '*': case '#':
        return () => {
          const { s, here } = at()
          const [a, b] = wordAt(s, here)
          if (a === b || cls(s[a]) !== 1) return null
          this.search = { re: new RegExp('\\b' + escapeRe(s.slice(a, b)) + '\\b', 'g'), back: k === '#' }
          return this.searchMotion(false, n)
        }
      case 'C-d': {
        return () => {
          const r = Math.min(this.lines.length - 1, this.row + HALF * n)
          return rowMotion(r, this.firstNonBlank(r))
        }
      }
      case 'C-u': {
        return () => {
          const r = Math.max(0, this.row - HALF * n)
          return rowMotion(r, this.firstNonBlank(r))
        }
      }
    }
    return 'bad'
  }

  private find(k: string, ch: string, n: number, repeat = false): Motion {
    const line = this.lines[this.row]
    let c = this.col
    const fwd = k === 'f' || k === 't'
    for (let t = 0; t < n; t++) {
      // ; after t/T must step over the character it stopped next to
      let from = fwd ? c + 1 : c - 1
      if (repeat && t === 0 && (k === 't' || k === 'T')) from += fwd ? 1 : -1
      const found = fwd ? line.indexOf(ch, from) : from < 0 ? -1 : line.lastIndexOf(ch, from)
      if (found < 0) return null
      c = found
    }
    if (k === 't') c--
    if (k === 'T') c++
    return { off: this.off(this.row, c), incl: fwd }
  }

  private searchMotion(reverse: boolean, n: number): Motion {
    if (!this.search) return null
    const back = this.search.back !== reverse
    const s = this.text
    let o = this.off(this.row, this.col)
    const hits = [...s.matchAll(this.search.re)].map((m) => m.index!)
    if (!hits.length) {
      this.msg = 'Pattern not found'
      return null
    }
    for (let t = 0; t < n; t++) o = back ? ([...hits].reverse().find((h) => h < o) ?? hits.at(-1)!) : (hits.find((h) => h > o) ?? hits[0])
    return { off: o }
  }

  private jumpSearch(reverse: boolean, n: number) {
    const m = this.searchMotion(reverse, n)
    if (m) this.moveTo(m.off)
  }

  // ── text objects ───────────────────────────────────────
  private textObject(ia: string, obj: string): Range | null {
    const s = this.text
    const here = this.off(this.row, this.col)
    const inner = ia === 'i'
    if (obj === 'w' || obj === 'W') {
      let [a, b] = wordAt(s, here, obj === 'W')
      if (!inner) {
        let e = b
        while (s[e] === ' ' || s[e] === '\t') e++
        if (e > b) b = e
        else while (a > 0 && (s[a - 1] === ' ' || s[a - 1] === '\t')) a--
      }
      return { a, b }
    }
    if (obj === '"' || obj === "'" || obj === '`') {
      const line = this.lines[this.row]
      const qs: number[] = []
      for (let c = 0; c < line.length; c++) if (line[c] === obj && line[c - 1] !== '\\') qs.push(c)
      for (let q = 0; q + 1 < qs.length; q += 2) {
        if (this.col <= qs[q + 1]) {
          const base = this.off(this.row, 0)
          if (inner) return { a: base + qs[q] + 1, b: base + qs[q + 1] }
          let b = qs[q + 1] + 1
          while (line[b] === ' ') b++
          return { a: base + qs[q], b: base + b }
        }
      }
      return null
    }
    if (obj === 'p') {
      const blank = (r: number) => this.lines[r].trim() === ''
      const kind = blank(this.row)
      let r1 = this.row
      let r2 = this.row
      while (r1 > 0 && blank(r1 - 1) === kind) r1--
      while (r2 < this.lines.length - 1 && blank(r2 + 1) === kind) r2++
      if (!inner) while (r2 < this.lines.length - 1 && blank(r2 + 1)) r2++
      return { r1, r2, lines: true }
    }
    const pair = PAIRS[obj]
    if (!pair) return null
    const [open, close] = pair
    // the nearest unmatched open bracket at or before the cursor
    let depth = 0
    let o = s[here] === close ? here - 1 : here
    for (; o >= 0; o--) {
      if (s[o] === close) depth++
      else if (s[o] === open) {
        if (depth === 0) break
        depth--
      }
    }
    if (o < 0) return null
    const c = matchPair(s, o)
    if (c < 0) return null
    if (!inner) return { a: o, b: c + 1 }
    const [ro] = this.pos(o)
    const [rc, cc] = this.pos(c)
    // a block whose brackets end their lines: operate on the lines between them
    if (rc > ro + 1 && s[o + 1] === '\n' && this.lines[rc].slice(0, cc).trim() === '') return { r1: ro + 1, r2: rc - 1, lines: true }
    return { a: o + 1, b: c }
  }

  private rangeTo(m: NonNullable<Motion>): Range {
    const here = this.off(this.row, this.col)
    if (m.lines) {
      const r = this.pos(m.off)[0]
      return { r1: Math.min(r, this.row), r2: Math.max(r, this.row), lines: true }
    }
    const a = Math.min(here, m.off)
    const b = Math.max(here, m.off) + (m.incl ? 1 : 0)
    return { a, b }
  }

  // ── operators ──────────────────────────────────────────
  private applyOp(op: string, r: Range, keys: string[]): void {
    const s = this.text
    if (op !== 'y') this.snap()
    if (keys.length && op !== 'y') this.dot = keys
    if (r.lines) {
      const { r1, r2 } = r
      const block = this.lines.slice(r1, r2 + 1)
      if (op === 'y') {
        this.reg = { text: block.join('\n'), lines: true }
        this.row = r1
        this.clamp()
        return
      }
      if (op === 'd') {
        this.reg = { text: block.join('\n'), lines: true }
        this.lines.splice(r1, block.length)
        if (!this.lines.length) this.lines = ['']
        this.row = Math.min(r1, this.lines.length - 1)
        this.col = this.firstNonBlank(this.row)
      } else if (op === 'c') {
        this.reg = { text: block.join('\n'), lines: true }
        const indent = block[0].match(/^\s*/)![0]
        this.lines.splice(r1, block.length, indent)
        this.row = r1
        this.col = indent.length
        this.mode = 'insert'
        this.dotRec = keys.length ? [...keys] : null
        return
      } else if (op === '>' || op === '<') {
        for (let i = r1; i <= r2; i++)
          this.lines[i] = op === '>' ? (this.lines[i] ? SW + this.lines[i] : '') : this.lines[i].replace(new RegExp('^ {1,' + SW.length + '}'), '')
        this.row = r1
        this.col = this.firstNonBlank(r1)
      } else {
        for (let i = r1; i <= r2; i++) this.lines[i] = caseOp(op, this.lines[i])
        this.row = r1
      }
      this.clamp()
      this.want = this.col
      return
    }

    const { a, b } = r
    const piece = s.slice(a, b)
    if (op === 'y') {
      this.reg = { text: piece, lines: false }
      this.moveTo(a)
      return
    }
    if (op === 'd' || op === 'c') {
      if (piece) this.reg = { text: piece, lines: false }
      this.setText(s.slice(0, a) + s.slice(b))
      if (op === 'c') {
        ;[this.row, this.col] = this.pos(a)
        this.mode = 'insert'
        this.dotRec = keys.length ? [...keys] : null
        return
      }
      this.moveTo(a)
      return
    }
    if (op === '>' || op === '<') {
      this.undos.pop() // the line version below takes its own snapshot
      const [r1] = this.pos(a)
      const [r2] = this.pos(Math.max(a, b - 1))
      return this.applyOp(op, { r1, r2, lines: true }, keys)
    }
    this.setText(s.slice(0, a) + caseOp(op, piece) + s.slice(b))
    this.moveTo(a)
  }

  private put(before: boolean, n: number) {
    const { text, lines } = this.reg
    if (!text && !lines) return
    if (lines) {
      const block = Array(n).fill(text).join('\n').split('\n')
      const at = before ? this.row : this.row + 1
      this.lines.splice(at, 0, ...block)
      this.row = at
      this.col = this.firstNonBlank(at)
      return
    }
    const s = this.text
    const here = this.off(this.row, this.col) + (before || !this.lines[this.row].length ? 0 : 1)
    const ins = text.repeat(n)
    this.setText(s.slice(0, here) + ins + s.slice(here))
    this.moveTo(here + ins.length - 1)
  }

  private restore(from: Snap[], to: Snap[]) {
    const snap = from.pop()
    if (!snap) return void (this.msg = from === this.undos ? 'Already at oldest change' : 'Already at newest change')
    to.push({ lines: [...this.lines], row: this.row, col: this.col })
    this.lines = snap.lines
    this.row = snap.row
    this.col = snap.col
    this.clamp()
  }

  // ── : commands ─────────────────────────────────────────
  private ex(cmd: string) {
    cmd = cmd.trim()
    if (!cmd) return
    if (/^\d+$/.test(cmd)) {
      this.row = Math.max(0, Math.min(this.lines.length, +cmd) - 1)
      this.col = this.firstNonBlank(this.row)
      return this.clamp()
    }
    if (/^(w|wq|x|q!?|wa|qa)$/.test(cmd)) return void (this.msg = cmd.startsWith('w') || cmd === 'x' ? 'written' : '')
    const m = cmd.match(/^(%|'<,'>|\d+,\d+|\.)?\s*(sort|s|g|v)(.*)$/)
    if (!m) return void (this.msg = 'Not an editor command: ' + cmd)
    const [, range, name, args] = m
    let r1 = this.row
    let r2 = this.row
    if (range === '%' || (!range && name !== 's')) [r1, r2] = [0, this.lines.length - 1]
    else if (range === "'<,'>") {
      r1 = Math.min(this.anchor.row, this.row)
      r2 = Math.max(this.anchor.row, this.row)
    } else if (range && range.includes(',')) [r1, r2] = range.split(',').map((x) => Math.max(0, Math.min(this.lines.length - 1, +x - 1)))

    if (name === 'sort') {
      this.snap()
      const sorted = this.lines.slice(r1, r2 + 1).sort()
      this.lines.splice(r1, sorted.length, ...sorted)
      return
    }
    const sep = args[0]
    if (!sep) return void (this.msg = 'Missing pattern')
    const parts = splitUnescaped(args.slice(1), sep)
    const flags = parts[2] ?? ''
    let re: RegExp
    try {
      re = new RegExp(toJsRegex(parts[0] ?? ''), (name === 's' && flags.includes('g') ? 'g' : '') + (flags.includes('i') ? 'i' : ''))
    } catch {
      return void (this.msg = 'Invalid pattern')
    }
    if (name === 'g' || name === 'v') {
      if ((parts[1] ?? '').trim() !== 'd') return void (this.msg = 'Only :g/pattern/d works here')
      this.snap()
      const keep = this.lines.filter((l, i) => i < r1 || i > r2 || re.test(l) === (name === 'v'))
      this.lines = keep.length ? keep : ['']
      this.row = Math.min(this.row, this.lines.length - 1)
      return this.clamp()
    }
    // Vim's & and \1 in the replacement become JS $& and $1
    const rep = (parts[1] ?? '').replace(/\$/g, '$$$$').replace(/\\(\d)/g, '$$$1').replace(/(^|[^\\])&/g, '$1$$&').replace(/\\&/g, '&')
    let hits = 0
    this.snap()
    for (let i = r1; i <= r2; i++) {
      const before = this.lines[i]
      this.lines[i] = before.replace(re, rep)
      if (this.lines[i] !== before) {
        hits++
        this.row = i
      }
    }
    if (!hits) {
      this.undos.pop()
      this.msg = 'Pattern not found: ' + parts[0]
    }
    this.col = this.firstNonBlank(this.row)
    this.clamp()
  }
}

// ── helpers on flat text ─────────────────────────────────
function emptyLineAt(s: string, i: number) {
  return (s[i] === '\n' || i === s.length) && (i === 0 || s[i - 1] === '\n')
}
function wordFwd(s: string, i: number, big: boolean) {
  const c0 = cls(s[i], big)
  if (c0) while (i < s.length && cls(s[i], big) === c0) i++
  else if (s[i] === '\n') i++ // leaving an empty line
  while (i < s.length && cls(s[i], big) === 0) {
    if (emptyLineAt(s, i)) return i
    i++
  }
  return Math.min(i, Math.max(0, s.length - 1))
}
function wordBack(s: string, i: number, big: boolean) {
  if (i <= 0) return 0
  i--
  while (i > 0 && cls(s[i], big) === 0) {
    if (emptyLineAt(s, i)) return i
    i--
  }
  const c = cls(s[i], big)
  while (i > 0 && c && cls(s[i - 1], big) === c) i--
  return i
}
function wordEnd(s: string, i: number, big: boolean) {
  i++
  while (i < s.length && cls(s[i], big) === 0) i++
  const c = cls(s[i], big)
  while (i + 1 < s.length && c && cls(s[i + 1], big) === c) i++
  return Math.min(i, s.length - 1)
}
/** [start, end) of the word (or the run of spaces) under offset i */
function wordAt(s: string, i: number, big = false): [number, number] {
  if (s[i] === '\n' || i >= s.length) return [i, i]
  const c = cls(s[i], big)
  const same = (j: number) => j >= 0 && j < s.length && s[j] !== '\n' && cls(s[j], big) === c
  let a = i
  let b = i
  while (same(a - 1)) a--
  while (same(b)) b++
  return [a, b]
}
function matchPair(s: string, i: number) {
  const ch = s[i]
  const pairs: Record<string, [string, number]> = { '(': [')', 1], '[': [']', 1], '{': ['}', 1], ')': ['(', -1], ']': ['[', -1], '}': ['{', -1], '<': ['>', 1], '>': ['<', -1] }
  const p = pairs[ch]
  if (!p) return -1
  const [other, dir] = p
  let depth = 0
  for (let j = i; j >= 0 && j < s.length; j += dir) {
    if (s[j] === ch) depth++
    else if (s[j] === other && --depth === 0) return j
  }
  return -1
}
function swapCase(t: string) {
  return [...t].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('')
}
function caseOp(op: string, t: string) {
  return op === 'gU' ? t.toUpperCase() : op === 'gu' ? t.toLowerCase() : swapCase(t)
}
function escapeRe(t: string) {
  return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
/** Vim pattern to JS: \< \> become \b, \( \) \| \+ \? are the specials, bare ( ) | + ? { } are literal. */
function toJsRegex(p: string) {
  return p.replace(/\\[<>]/g, '\\b').replace(/\\([(){}|+?])|([(){}|+?])/g, (_, esc, bare) => (esc ? esc : '\\' + bare))
}
function splitUnescaped(t: string, sep: string) {
  const out: string[] = []
  let cur = ''
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '\\' && t[i + 1] === sep) {
      cur += sep
      i++
    } else if (t[i] === sep) {
      out.push(cur)
      cur = ''
    } else cur += t[i]
  }
  out.push(cur)
  return out
}
