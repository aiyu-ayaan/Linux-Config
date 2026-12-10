export type Challenge = {
  title: string
  start: string
  /** cursor [row, col] at the start */
  at?: [number, number]
  target: string
  /** keystrokes for three stars; Esc and Enter count as one each */
  par: number
  /** one way to do it at par, written like <Esc>, <CR> */
  solution: string
  tip: string
}
export type VimStage = {
  id: string
  title: string
  intro: string
  keys: [string, string][]
  challenges: Challenge[]
}

export const VIM: VimStage[] = [
  {
    id: 'v1',
    title: 'Modes',
    intro: 'Vim starts in normal mode, where letters are commands, not text. i drops you into insert mode to type; Esc brings you back. Most of the time you are in normal mode, moving and changing.',
    keys: [
      ['h j k l', 'left, down, up, right'],
      ['x', 'delete the character under the cursor'],
      ['i / a', 'insert before / after the cursor'],
      ['A', 'insert at the end of the line'],
      ['Esc', 'back to normal mode'],
      ['p', 'put back what you deleted, after the cursor'],
    ],
    challenges: [
      { title: 'One letter too many', start: 'Helllo, world', target: 'Hello, world', par: 3, solution: 'llx', tip: 'Move with l, then x.' },
      { title: 'A missing word', start: 'Vim is fast', target: 'Vim is very fast', par: 9, solution: 'wwivery <Esc>', tip: 'w hops a word. Then i, type, Esc.' },
      { title: 'Finish the sentence', start: 'Learn the keys', target: 'Learn the keys today.', par: 9, solution: 'A today.<Esc>', tip: 'A jumps to the end and inserts.' },
      { title: 'Swapped letters', start: 'line one\nlnie two', target: 'line one\nline two', par: 4, solution: 'jlxp', tip: 'x then p swaps two letters.' },
    ],
  },
  {
    id: 'v2',
    title: 'Words',
    intro: 'Moving one letter at a time is slow. w, b and e move by words. Put d (delete) or c (change) in front of a motion and it acts on everything the motion covers: dw deletes a word.',
    keys: [
      ['w / b', 'next word / back a word'],
      ['e', 'end of the word'],
      ['dw', 'delete to the next word'],
      ['cw', 'change the word: delete it and start typing'],
      ['3w', 'a number repeats: three words on'],
    ],
    challenges: [
      { title: 'Said twice', start: 'this this is wrong', target: 'this is wrong', par: 2, solution: 'dw', tip: 'd plus a motion deletes what it covers.' },
      { title: 'Wrong colour', start: 'the quick red fox', target: 'the quick brown fox', par: 10, solution: 'wwcwbrown<Esc>', tip: 'cw removes the word and leaves you typing.' },
      { title: 'From the far end', start: 'one two three four', at: [0, 17], target: 'one two four', par: 4, solution: 'bbdw', tip: 'b goes back a word.' },
      { title: 'Two words at once', start: 'keep drop drop keep', target: 'keep keep', par: 4, solution: 'wd2w', tip: 'A count between d and w: d2w.' },
    ],
  },
  {
    id: 'v3',
    title: 'Lines',
    intro: 'Whole-line moves: 0 and $ for the ends, gg and G for the top and bottom of the file. o and O open a new line. Doubling an operator acts on the line: dd deletes it.',
    keys: [
      ['0 / ^ / $', 'line start / first character / line end'],
      ['gg / G', 'top / bottom of the file'],
      ['dd', 'delete the line'],
      ['o / O', 'new line below / above, in insert mode'],
      ['D / C', 'delete / change to the end of the line'],
    ],
    challenges: [
      { title: 'Bottom line', start: 'keep\nkeep\nkeep\ndelete me', target: 'keep\nkeep\nkeep', par: 3, solution: 'Gdd', tip: 'G goes to the last line.' },
      { title: 'The middle one', start: 'first\nthird', target: 'first\nsecond\nthird', par: 8, solution: 'osecond<Esc>', tip: 'o opens a line below.' },
      { title: 'One on top', start: 'b\nc', target: 'a\nb\nc', par: 3, solution: 'Oa<Esc>', tip: 'O opens a line above.' },
      { title: 'New value', start: 'value: 10 (default)', target: 'value: 42', par: 6, solution: 'wwC42<Esc>', tip: 'C changes to the end of the line.' },
      { title: 'Back to the top', start: 'remove me\nkeep\nkeep', at: [2, 0], target: 'keep\nkeep', par: 4, solution: 'ggdd', tip: 'gg is the first line.' },
    ],
  },
  {
    id: 'v4',
    title: 'Find on a line',
    intro: 'f jumps to a character on the line, t stops just before it. ; repeats the jump. With d or c they say exactly how far: dt( deletes up to the bracket.',
    keys: [
      ['f x / F x', 'jump to x, forward / back'],
      ['t x', 'jump to just before x'],
      ['; / ,', 'repeat the last f or t / backwards'],
      ['dt x / ct x', 'delete / change up to x'],
    ],
    challenges: [
      { title: 'Lose the colon', start: 'key: value', target: 'key value', par: 3, solution: 'f:x', tip: 'f: lands on the colon.' },
      { title: 'Everything before', start: 'remove all of this(keep)', target: '(keep)', par: 3, solution: 'dt(', tip: 'dt( stops before the bracket.' },
      { title: 'Third comma', start: 'a,b,c,d', target: 'a,b,cd', par: 4, solution: '3f,x', tip: 'A count works on f too.' },
      { title: 'Change the greeting', start: "print('hi') # greet", target: "print('bye') # greet", par: 10, solution: "f'lct'bye<Esc>", tip: "ct' changes up to the quote." },
    ],
  },
  {
    id: 'v5',
    title: 'Text objects',
    intro: 'Text objects name a piece of text by its shape, wherever the cursor is inside it: iw is the word, i" is inside the quotes, i( inside the brackets, ap a paragraph. i is inside, a includes the edges.',
    keys: [
      ['ciw', 'change the word under the cursor'],
      ['ci" / ci(', 'change inside quotes / brackets'],
      ['da"', 'delete the quotes and what is in them'],
      ['di{', 'empty a { } block'],
      ['dap', 'delete a paragraph'],
    ],
    challenges: [
      { title: 'Rename it', start: 'title = "Untitled"', target: 'title = "Linux-Config"', par: 16, solution: 'ci"Linux-Config<Esc>', tip: 'ci" works from anywhere before the quotes too.' },
      { title: 'New arguments', start: 'draw(10, 20, 30)', at: [0, 6], target: 'draw(x, y)', par: 8, solution: 'ci(x, y<Esc>', tip: 'ci( empties the brackets.' },
      { title: 'Middle of a word', start: 'the fox jumps over', at: [0, 10], target: 'the fox leaps over', par: 9, solution: 'ciwleaps<Esc>', tip: 'ciw does not care where in the word you are.' },
      { title: 'Empty the block', start: 'if (ok) {\n  a()\n  b()\n}', at: [1, 2], target: 'if (ok) {\n}', par: 3, solution: 'di{', tip: 'di{ takes the lines inside.' },
      { title: 'Drop a paragraph', start: 'keep\n\ndrop\ndrop\n\nkeep too', at: [2, 0], target: 'keep\n\nkeep too', par: 3, solution: 'dap', tip: 'ap includes the blank line after it.' },
    ],
  },
  {
    id: 'v6',
    title: 'Copy, paste, repeat',
    intro: 'yy copies a line and p puts it below. The dot repeats your last change, whatever it was, so you make a change once and then just press . where it is needed.',
    keys: [
      ['yy / p / P', 'copy the line / put below / put above'],
      ['ddp', 'swap a line with the one below'],
      ['J', 'join the next line onto this one'],
      ['>>', 'indent the line; >j indents two'],
      ['.', 'repeat the last change'],
    ],
    challenges: [
      { title: 'Wrong order', start: 'second\nfirst', target: 'first\nsecond', par: 3, solution: 'ddp', tip: 'Delete it, put it back below.' },
      { title: 'Three of them', start: 'row', target: 'row\nrow\nrow', par: 4, solution: 'yy2p', tip: 'A count on p puts it more than once.' },
      { title: 'One line', start: 'one\ntwo\nthree', target: 'one two three', par: 2, solution: 'JJ', tip: 'J joins with a space.' },
      { title: 'Semicolons', start: 'a\nb\nc\nd', target: 'a;\nb;\nc;\nd;', par: 9, solution: 'A;<Esc>j.j.j.', tip: 'Make the change once, then j and .' },
      { title: 'Indent the body', start: 'def f():\nreturn 1\nreturn 2', target: 'def f():\n  return 1\n  return 2', par: 3, solution: 'j>j', tip: '> takes a motion like d does.' },
    ],
  },
  {
    id: 'v7',
    title: 'Search and replace',
    intro: '/ searches, n goes to the next match. :%s/old/new/g replaces in the whole file: % means every line, g every match on a line. \\< and \\> match whole words only.',
    keys: [
      ['/text Enter', 'search forward; n / N next / previous'],
      ['*', 'search the word under the cursor'],
      [':%s/a/b/g', 'replace a with b everywhere'],
      [':%s/\\<a\\>/b/g', 'whole words only'],
      [':g/text/d', 'delete every line containing text'],
    ],
    challenges: [
      { title: 'Find the bug', start: 'ok\nok\nok\nBUG\nok\nok', target: 'ok\nok\nok\nok\nok', par: 7, solution: '/BUG<CR>dd', tip: 'Search for it, then dd.' },
      { title: 'Cats to dogs', start: 'cat sat on a cat\nthe cat', target: 'dog sat on a dog\nthe dog', par: 14, solution: ':%s/cat/dog/g<CR>', tip: '% for every line, g for every match.' },
      { title: 'Whole words only', start: 'cat catalog cat', target: 'dog catalog dog', par: 18, solution: ':%s/\\<cat\\>/dog/g<CR>', tip: '\\< and \\> mark the word edges.' },
      { title: 'No more TODOs', start: 'a\nTODO x\nb\nTODO y\nc', target: 'a\nb\nc', par: 10, solution: ':g/TODO/d<CR>', tip: ':g runs a command on matching lines.' },
    ],
  },
  {
    id: 'v8',
    title: 'Visual mode and macros',
    intro: 'v selects characters, V whole lines; then an operator acts on the selection. A macro records keys into a letter: qa starts, q stops, @a plays it back, 4@a four times.',
    keys: [
      ['v / V', 'select characters / lines'],
      ['U / u', 'selection to upper / lower case'],
      ['> / <', 'indent / outdent the selection'],
      ['qa … q', 'record a macro into a'],
      ['@a / @@', 'play macro a / play it again'],
    ],
    challenges: [
      { title: 'Shout', start: 'make this loud', target: 'MAKE THIS LOUD', par: 2, solution: 'VU', tip: 'Select the line, then U.' },
      { title: 'Indent all', start: 'a\nb\nc\nd', target: '  a\n  b\n  c\n  d', par: 3, solution: 'VG>', tip: 'V then G selects to the end.' },
      { title: 'A list', start: '1\n2\n3\n4\n5', target: '- 1\n- 2\n- 3\n- 4\n- 5', par: 11, solution: 'qaI- <Esc>jq4@a', tip: 'Record one line, play it four times.' },
      { title: 'Quote them all', start: 'apple\nbanana\ncherry', target: '"apple",\n"banana",\n"cherry",', par: 14, solution: 'qaI"<Esc>A",<Esc>jq2@a', tip: 'End the macro on the next line so it chains.' },
    ],
  },
]

/** stars for a solved challenge: par or better 3, within half again 2, else 1 */
export const starsFor = (keys: number, par: number) => (keys <= par ? 3 : keys <= Math.ceil(par * 1.5) ? 2 : 1)

/** split '<Esc>'-style notation into engine keys */
export function keysOf(solution: string): string[] {
  const names: Record<string, string> = { Esc: 'Escape', CR: 'Enter', BS: 'Backspace' }
  return [...solution.matchAll(/<(Esc|CR|BS|C-\w)>|./g)].map((m) => (m[1] ? (names[m[1]] ?? m[1]) : m[0]))
}
