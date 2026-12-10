import { describe, expect, it } from 'vitest'
import { HOME, Shell } from './shell'

const sh = () => new Shell()

describe('navigation', () => {
  it('pwd, cd, cd .., cd ~, cd -', () => {
    const s = sh()
    expect(s.run('pwd').out).toBe(HOME)
    s.run('cd notes')
    expect(s.cwd).toBe(HOME + '/notes')
    expect(s.where).toBe('~/notes')
    s.run('cd ..')
    expect(s.cwd).toBe(HOME)
    s.run('cd /etc')
    s.run('cd -')
    expect(s.cwd).toBe(HOME)
    s.run('cd /tmp && cd ~')
    expect(s.cwd).toBe(HOME)
    expect(s.run('cd nope').ok).toBe(false)
  })
  it('ls hides dotfiles unless -a', () => {
    const s = sh()
    expect(s.run('ls').out).not.toContain('.secret')
    expect(s.run('ls -a').out).toContain('.secret')
    expect(s.run('ls -la').out).toMatch(/-rw-r--r-- you +\d+ \.secret/)
  })
})

describe('files', () => {
  it('mkdir -p, touch, cp, mv, rm', () => {
    const s = sh()
    expect(s.run('mkdir a/b').ok).toBe(false)
    s.run('mkdir -p a/b && touch a/b/x.txt')
    expect(s.get('a/b/x.txt')?.kind).toBe('file')
    s.run('cp a/b/x.txt y.txt')
    s.run('mv y.txt a')
    expect(s.get('a/y.txt')).toBeTruthy()
    expect(s.get('y.txt')).toBeUndefined()
    expect(s.run('rm a').ok).toBe(false)
    s.run('rm -r a')
    expect(s.get('a')).toBeUndefined()
  })
  it('refuses to remove home', () => {
    expect(sh().run('rm -r ~').ok).toBe(false)
  })
  it('mv renames, cp -r copies folders', () => {
    const s = sh()
    s.run('mv fruits.txt f.txt')
    expect(s.get('f.txt')).toBeTruthy()
    s.run('cp -r notes backup')
    expect(s.get('backup/todo.txt')).toBeTruthy()
    s.run('echo changed > backup/todo.txt')
    expect(s.run('cat notes/todo.txt').out).toContain('buy coffee')
  })
})

describe('text', () => {
  it('cat, head, tail, wc', () => {
    const s = sh()
    expect(s.run('head -n 2 notes/todo.txt').out).toBe('buy coffee\nfix the fan')
    expect(s.run('tail -n 1 notes/todo.txt').out).toBe('learn grep')
    expect(s.run('wc -l notes/todo.txt').out).toBe('5')
  })
  it('grep flags', () => {
    const s = sh()
    expect(s.run('grep fan notes/todo.txt').out).toBe('fix the fan\nclean the fan')
    expect(s.run('grep -c ERROR logs/app.log').out).toBe('3')
    expect(s.run('grep -n learn notes/todo.txt').out).toBe('3:learn vim\n5:learn grep')
    expect(s.run('grep -i error logs/app.log').out.split('\n')).toHaveLength(3)
    expect(s.run('grep -v fan notes/todo.txt').out).not.toContain('fan')
    expect(s.run('grep -r hello projects').out).toContain('projects/hello.sh:echo hello from a script')
    expect(s.run('grep nothing-here notes/todo.txt').ok).toBe(false)
  })
  it('pipes, sort, uniq -c, redirects', () => {
    const s = sh()
    expect(s.run('sort fruits.txt | uniq -c | sort -rn | head -n 1').out.trim()).toBe('3 apple')
    s.run('grep ERROR logs/app.log > errors.txt')
    expect(s.run('wc -l errors.txt').out).toBe('3')
    s.run('echo one > n.txt; echo two >> n.txt')
    expect(s.run('cat n.txt').out).toBe('one\ntwo')
  })
  it('quotes and globs', () => {
    const s = sh()
    s.run('cd logs')
    expect(s.run('ls *.log').out).toBe('app.log  old.log')
    s.run('cd ~')
    expect(s.run('find . -name "*.log"').out.split('\n').sort()).toEqual(['./logs/app.log', './logs/old.log'])
    expect(s.run('echo "a  b"').out).toBe('a  b')
  })
})

describe('permissions and processes', () => {
  it('a script runs only after chmod +x', () => {
    const s = sh()
    s.run('cd projects')
    expect(s.run('./hello.sh').ok).toBe(false)
    s.run('chmod +x hello.sh')
    expect(s.run('ls -l hello.sh').out).toMatch(/^-rwxr-xr-x/)
    expect(s.run('./hello.sh').out).toBe('hello from a script\nyou ran ./hello.sh')
    s.run('chmod 600 hello.sh')
    expect(s.run('ls -l hello.sh').out).toMatch(/^-rw-------/)
  })
  it('ps and kill', () => {
    const s = sh()
    expect(s.run('ps').out).toContain('frozen-app')
    s.run('kill 4242')
    expect(s.run('ps').out).not.toContain('frozen-app')
    expect(s.run('kill 1').ok).toBe(false)
  })
  it('&& stops after a failure', () => {
    const s = sh()
    s.run('cd nowhere && touch made.txt')
    expect(s.get('made.txt')).toBeUndefined()
  })
})
