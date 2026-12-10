import { describe, expect, it } from 'vitest'
import { Vim } from './vim'

/** Type keys: plain characters, or <Esc> <CR> <BS> <C-r> style names. */
function run(text: string, keys: string, row = 0, col = 0) {
  const v = new Vim(text, row, col)
  const names: Record<string, string> = { Esc: 'Escape', CR: 'Enter', BS: 'Backspace', Tab: 'Tab' }
  for (const m of keys.matchAll(/<(Esc|CR|BS|Tab|C-\w)>|./g)) v.key(m[1] ? (names[m[1]] ?? m[1]) : m[0])
  return v
}

describe('motions', () => {
  it('w, b, e move by words and punctuation', () => {
    expect(run('foo.bar baz', 'w').col).toBe(3)
    expect(run('foo.bar baz', 'ww').col).toBe(4)
    expect(run('foo.bar baz', 'W').col).toBe(8)
    expect(run('foo bar', 'e').col).toBe(2)
    expect(run('foo bar', '$b').col).toBe(4)
  })
  it('w crosses lines and stops on empty lines', () => {
    const v = run('one\n\ntwo', 'w')
    expect([v.row, v.col]).toEqual([1, 0])
    const v2 = run('one\n\ntwo', 'ww')
    expect([v2.row, v2.col]).toEqual([2, 0])
  })
  it('0 ^ $ gg G and counts', () => {
    expect(run('  hi there', '$').col).toBe(9)
    expect(run('  hi there', '$^').col).toBe(2)
    expect(run('  hi there', '$0').col).toBe(0)
    expect(run('a\nb\nc\nd', 'G').row).toBe(3)
    expect(run('a\nb\nc\nd', 'Ggg').row).toBe(0)
    expect(run('a\nb\nc\nd', '3G').row).toBe(2)
    expect(run('a\nb\nc\nd', '2j').row).toBe(2)
  })
  it('j keeps the column it wanted', () => {
    const v = run('abcdef\nab\nabcdef', '$jj')
    expect([v.row, v.col]).toEqual([2, 5])
  })
  it('f t ; ,', () => {
    expect(run('a,b,c,d', 'f,').col).toBe(1)
    expect(run('a,b,c,d', 'f,;').col).toBe(3)
    expect(run('a,b,c,d', 'f,;,').col).toBe(1)
    expect(run('a,b,c,d', 't,').col).toBe(0)
    expect(run('a,b,c,d', '2f,').col).toBe(3)
    expect(run('a,b,c,d', '$F,').col).toBe(5)
  })
  it('% jumps to the matching bracket', () => {
    expect(run('f(a, (b))', '%').col).toBe(8)
    expect(run('f(a, (b))', '%%').col).toBe(1)
  })
  it('{ and } move by paragraph', () => {
    expect(run('a\nb\n\nc\nd', '}').row).toBe(2)
    expect(run('a\nb\n\nc\nd', 'G{').row).toBe(2)
  })
})

describe('operators', () => {
  it('x, dd, dw, D, cw', () => {
    expect(run('hello', 'x').text).toBe('ello')
    expect(run('hello', '3x').text).toBe('lo')
    expect(run('a\nb\nc', 'dd').text).toBe('b\nc')
    expect(run('a\nb\nc', '2dd').text).toBe('c')
    expect(run('one two three', 'dw').text).toBe('two three')
    expect(run('one two three', 'd2w').text).toBe('three')
    expect(run('one two', 'wD').text).toBe('one ')
    expect(run('one two', 'cwONE<Esc>').text).toBe('ONE two')
  })
  it('dw on the last word does not join lines', () => {
    expect(run('one two\nthree', 'wdw').text).toBe('one \nthree')
  })
  it('text objects: iw aw i" a" i( i{', () => {
    expect(run('say hello world', 'wdiw').text).toBe('say  world')
    expect(run('say hello world', 'wdaw').text).toBe('say world')
    expect(run('x = "old text";', 'ci"new<Esc>').text).toBe('x = "new";')
    expect(run('x = "old text";', 'da"').text).toBe('x = ;')
    expect(run('f(a, b)', 'faci(x<Esc>').text).toBe('f(x)')
    expect(run('f(a, (b))', 'fbdi(').text).toBe('f(a, ())')
    expect(run('if (x) {\n  a()\n  b()\n}', 'jdi{').text).toBe('if (x) {\n}')
  })
  it('yank and put, line and character', () => {
    expect(run('a\nb', 'yyp').text).toBe('a\na\nb')
    expect(run('a\nb', 'yyjP').text).toBe('a\na\nb')
    expect(run('a\nb', 'ddp').text).toBe('b\na')
    expect(run('ab', 'xp').text).toBe('ba')
    expect(run('one two', 'yiwwviwp').text).toBe('one one')
    expect(run('abc x', 'yiwfxvp').text).toBe('abc abc')
    expect(run('a b c', 'yiwwvp').text).toBe('a a c')
    expect(run('a b c', 'yiwwvpu').text).toBe('a b c')
    expect(run('x\ny', 'yyjVp').text).toBe('x\nx')
  })
  it('indent, case, join, replace, toggle', () => {
    expect(run('a\nb', '>j').text).toBe('  a\n  b')
    expect(run('  a', '<<').text).toBe('a')
    expect(run('hello world', 'gUiw').text).toBe('HELLO world')
    expect(run('Hello', '~~').text).toBe('hEllo')
    expect(run('a\n  b', 'J').text).toBe('a b')
    expect(run('cat', 'rb').text).toBe('bat')
  })
})

describe('insert mode', () => {
  it('i a A I o O', () => {
    expect(run('bc', 'ia<Esc>').text).toBe('abc')
    expect(run('ac', 'ab<Esc>').text).toBe('abc')
    expect(run('ab', 'Ac<Esc>').text).toBe('abc')
    expect(run('  b', 'Ia<Esc>').text).toBe('  ab')
    expect(run('a', 'ob<Esc>').text).toBe('a\nb')
    expect(run('b', 'Oa<Esc>').text).toBe('a\nb')
  })
  it('Enter keeps indent, Backspace joins', () => {
    expect(run('  ab', 'Ia<Esc>la<CR>x<Esc>').text).toBe('  aa\n  xb')
    expect(run('a\nb', 'ji<BS><Esc>').text).toBe('ab')
  })
  it('Esc steps the cursor back', () => {
    expect(run('ab', 'Acd<Esc>').col).toBe(3)
  })
})

describe('undo, redo, dot, macros', () => {
  it('u and Ctrl+R', () => {
    expect(run('abc', 'xxu').text).toBe('bc')
    expect(run('abc', 'xxuu').text).toBe('abc')
    expect(run('abc', 'xxuu<C-r>').text).toBe('bc')
    expect(run('abc', 'Axyz<Esc>u').text).toBe('abc')
  })
  it('. repeats the last change, inserts included', () => {
    expect(run('a b c d', 'dw.').text).toBe('c d')
    expect(run('a\nb\nc', 'A;<Esc>j.j.').text).toBe('a;\nb;\nc;')
    expect(run('one two three', 'cwX<Esc>w.').text).toBe('X X three')
    expect(run('abcd', 'x..').text).toBe('d')
  })
  it('macros record and replay', () => {
    expect(run('1\n2\n3', 'qaA,<Esc>jq2@a').text).toBe('1,\n2,\n3,')
    expect(run('a\nb\nc', 'qqI- <Esc>jq@q@@').text).toBe('- a\n- b\n- c')
  })
})

describe('search and :commands', () => {
  it('/ n N * go to matches', () => {
    expect(run('a x b x c x', '/x<CR>').col).toBe(2)
    expect(run('a x b x c x', '/x<CR>n').col).toBe(6)
    expect(run('a x b x c x', '/x<CR>nN').col).toBe(2)
    expect(run('foo bar foo', '*').col).toBe(8)
  })
  it(':%s with g, whole words, groups and confirmation-free replace', () => {
    expect(run('a a\na', ':%s/a/b/g<CR>').text).toBe('b b\nb')
    expect(run('a a\na', ':s/a/b/<CR>').text).toBe('b a\na')
    expect(run('cat catalog', ':%s/\\<cat\\>/dog/g<CR>').text).toBe('dog catalog')
    expect(run('john smith', ':s/\\(\\w\\+\\) \\(\\w\\+\\)/\\2 \\1/<CR>').text).toBe('smith john')
    expect(run('a.b', ':s/a.b/[&]/<CR>').text).toBe('[a.b]')
  })
  it(':g/x/d, :v/x/d, :sort, :42', () => {
    expect(run('keep\nTODO a\nkeep\nTODO b', ':g/TODO/d<CR>').text).toBe('keep\nkeep')
    expect(run('keep\nTODO a\nkeep', ':v/TODO/d<CR>').text).toBe('TODO a')
    expect(run('c\na\nb', ':sort<CR>').text).toBe('a\nb\nc')
    expect(run('a\nb\nc', ':3<CR>').row).toBe(2)
  })
  it('a bad pattern leaves the text alone', () => {
    const v = run('abc', ':s/[/x/<CR>')
    expect(v.text).toBe('abc')
    expect(v.msg).toMatch(/Invalid/)
  })
})

describe('visual mode', () => {
  it('v and V with operators', () => {
    expect(run('hello world', 'vwd').text).toBe('orld')
    expect(run('hello world', 'veU').text).toBe('HELLO world')
    expect(run('a\nb\nc', 'Vjd').text).toBe('c')
    expect(run('a\nb', 'Vj>').text).toBe('  a\n  b')
    expect(run('x "in" y', 'fivi"d').text).toBe('x "" y')
  })
  it(":'<,'> s works on the selection", () => {
    expect(run('a\na\na', "Vj:s/a/b/<CR>").text).toBe('b\nb\na')
  })
})

describe('scoring', () => {
  it('counts every key pressed', () => {
    expect(run('abc', 'dw').keys).toBe(2)
    expect(run('abc', 'ix<Esc>').keys).toBe(3)
  })
})
