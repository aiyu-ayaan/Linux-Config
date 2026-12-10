import { HOME, type Shell } from './shell'

export type Task = {
  ask: string
  hint: string
  /** commands that complete the task from the state the earlier tasks leave */
  answer: string[]
  check: (sh: Shell) => boolean
}
export type LinuxStage = {
  id: string
  title: string
  intro: string
  /** the commands this stage teaches, with one line each */
  keys: [string, string][]
  tasks: Task[]
}

const lastCmd = (sh: Shell) => sh.history.at(-1) ?? ''
const out = (sh: Shell) => sh.last.out
const isFile = (sh: Shell, p: string) => sh.get(p)?.kind === 'file'
const text = (sh: Shell, p: string) => {
  const n = sh.get(p)
  return n?.kind === 'file' ? n.text : ''
}

export const LINUX: LinuxStage[] = [
  {
    id: 'l1',
    title: 'Where am I',
    intro: 'A terminal always stands in one folder. Everything you type happens there, so the first skill is knowing where that is and moving around.',
    keys: [
      ['pwd', 'print the folder you are in'],
      ['ls', 'list it; ls -a also shows hidden files (names starting with a dot)'],
      ['cd name', 'go into a folder'],
      ['cd ..', 'go up one folder; cd ~ goes home from anywhere'],
      ['cat file', 'print a file'],
    ],
    tasks: [
      { ask: 'Print the folder you are in.', hint: 'Three letters: print working directory.', answer: ['pwd'], check: (s) => /^pwd\b/.test(lastCmd(s)) },
      { ask: 'List what is in it.', hint: 'Two letters, short for list.', answer: ['ls'], check: (s) => /^ls\b/.test(lastCmd(s)) && s.last.ok },
      { ask: 'Go into the notes folder.', hint: 'cd, then the folder name.', answer: ['cd notes'], check: (s) => s.cwd === HOME + '/notes' },
      { ask: 'Go back up to your home folder.', hint: 'Two dots mean the folder above.', answer: ['cd ..'], check: (s) => s.cwd === HOME },
      { ask: 'There is a hidden file in home. Find it and print it.', hint: 'ls -a shows names that start with a dot. Then cat it.', answer: ['ls -a', 'cat .secret'], check: (s) => out(s).includes('hidden file was here') },
    ],
  },
  {
    id: 'l2',
    title: 'Make and break',
    intro: 'Folders and files are cheap. Make some, copy and rename them, then delete them. There is no bin in a terminal: rm is final, so it is worth practising here first.',
    keys: [
      ['mkdir name', 'make a folder; -p makes missing parents too'],
      ['touch name', 'make an empty file'],
      ['cp from to', 'copy; cp -r for a folder'],
      ['mv from to', 'move, or rename when "to" is a new name'],
      ['rm name', 'delete a file; rm -r deletes a folder and everything in it'],
    ],
    tasks: [
      { ask: 'Make a folder called practice.', hint: 'mkdir practice', answer: ['mkdir practice'], check: (s) => s.get('~/practice')?.kind === 'dir' },
      { ask: 'Inside it, make an empty file called notes.txt.', hint: 'touch takes a path: practice/notes.txt', answer: ['touch practice/notes.txt'], check: (s) => isFile(s, '~/practice/notes.txt') },
      { ask: 'Copy fruits.txt into practice.', hint: 'cp, the file, then the folder.', answer: ['cp fruits.txt practice'], check: (s) => isFile(s, '~/practice/fruits.txt') },
      { ask: 'Rename practice/notes.txt to practice/done.txt.', hint: 'Renaming is mv with a new name.', answer: ['mv practice/notes.txt practice/done.txt'], check: (s) => isFile(s, '~/practice/done.txt') && !s.get('~/practice/notes.txt') },
      { ask: 'Delete the whole practice folder.', hint: 'rm needs -r for a folder.', answer: ['rm -r practice'], check: (s) => !s.get('~/practice') },
    ],
  },
  {
    id: 'l3',
    title: 'Reading files',
    intro: 'Most of the time you only want part of a file: the start, the end, or how long it is. Logs grow at the bottom, so tail is the one you will use most.',
    keys: [
      ['cat file', 'the whole file'],
      ['head -n 5 file', 'the first 5 lines'],
      ['tail -n 5 file', 'the last 5 lines'],
      ['wc -l file', 'count the lines'],
    ],
    tasks: [
      { ask: 'Print notes/todo.txt.', hint: 'cat and the path.', answer: ['cat notes/todo.txt'], check: (s) => out(s).includes('buy coffee') && out(s).includes('learn grep') },
      { ask: 'Now show only its first 2 lines.', hint: 'head -n 2 notes/todo.txt', answer: ['head -n 2 notes/todo.txt'], check: (s) => out(s) === 'buy coffee\nfix the fan' },
      { ask: 'Show the last 3 lines of logs/app.log.', hint: 'tail works like head, from the bottom.', answer: ['tail -n 3 logs/app.log'], check: (s) => out(s) === '09:03:10 ERROR database timeout\n09:04:00 INFO  GET /health\n09:05:31 ERROR disk almost full' },
      { ask: 'How many lines does logs/app.log have?', hint: 'wc counts; -l means lines.', answer: ['wc -l logs/app.log'], check: (s) => /^wc\b/.test(lastCmd(s)) && out(s).trim() === '8' },
    ],
  },
  {
    id: 'l4',
    title: 'Finding things',
    intro: 'grep finds lines inside files, find finds files by name. Between them you rarely need to open anything to know what is in it.',
    keys: [
      ['grep word file', 'lines containing word; -i ignores case, -n adds line numbers'],
      ['grep -c word file', 'just the number of matching lines'],
      ['grep -r word folder', 'search every file below a folder'],
      ['find . -name "*.log"', 'files below here whose name matches; quote the pattern'],
    ],
    tasks: [
      { ask: 'Show the lines with ERROR in logs/app.log.', hint: 'grep ERROR logs/app.log', answer: ['grep ERROR logs/app.log'], check: (s) => out(s).split('\n').length === 3 && out(s).split('\n').every((l) => l.includes('ERROR')) },
      { ask: 'Now just count them.', hint: 'grep has a flag for counting.', answer: ['grep -c ERROR logs/app.log'], check: (s) => /^grep\b/.test(lastCmd(s)) && out(s).trim() === '3' },
      { ask: 'Find every .log file below your home folder.', hint: 'find . -name "*.log"', answer: ['find . -name "*.log"'], check: (s) => out(s).includes('logs/app.log') && out(s).includes('logs/old.log') },
      { ask: 'Which file in projects contains the word hello?', hint: 'grep -r searches a whole folder.', answer: ['grep -r hello projects'], check: (s) => out(s).includes('hello.sh') },
    ],
  },
  {
    id: 'l5',
    title: 'Pipes',
    intro: 'The | sends one command’s output into the next. Small tools chained together answer questions none of them can alone. > saves output to a file, >> adds to the end of one.',
    keys: [
      ['a | b', 'feed the output of a into b'],
      ['sort', 'sort lines; -r reverses, -n sorts numbers'],
      ['uniq -c', 'count repeated lines (they must be next to each other, so sort first)'],
      ['cmd > file', 'write the output to a file (replaces it)'],
      ['cmd >> file', 'add the output to the end of a file'],
    ],
    tasks: [
      { ask: 'Print fruits.txt sorted.', hint: 'sort fruits.txt', answer: ['sort fruits.txt'], check: (s) => out(s) === 'apple\napple\napple\nbanana\nbanana\ncherry' },
      { ask: 'Count how many of each fruit there are.', hint: 'sort fruits.txt | uniq -c', answer: ['sort fruits.txt | uniq -c'], check: (s) => /3 apple/.test(out(s)) && /2 banana/.test(out(s)) && /1 cherry/.test(out(s)) },
      { ask: 'Save the ERROR lines of logs/app.log into errors.txt.', hint: 'grep … > errors.txt', answer: ['grep ERROR logs/app.log > errors.txt'], check: (s) => text(s, '~/errors.txt').trim().split('\n').filter((l) => l.includes('ERROR')).length === 3 },
      { ask: 'Add a last line saying checked to errors.txt, keeping what is there.', hint: 'echo checked, with >> instead of >.', answer: ['echo checked >> errors.txt'], check: (s) => /ERROR[^]*\nchecked\n$/.test(text(s, '~/errors.txt')) },
    ],
  },
  {
    id: 'l6',
    title: 'Permissions',
    intro: 'Every file says who may read (r), write (w) and run (x) it, for you, your group and everyone else. A script will not run until it has x.',
    keys: [
      ['ls -l', 'the long listing: permissions on the left, like -rw-r--r--'],
      ['chmod +x file', 'make a file runnable'],
      ['chmod 600 file', 'the number form: 6 = rw for you, 0 for group and others'],
      ['./file', 'run a file in this folder'],
    ],
    tasks: [
      { ask: 'Go into projects and show the permissions of hello.sh.', hint: 'cd projects, then ls -l hello.sh', answer: ['cd projects', 'ls -l hello.sh'], check: (s) => /^-rw-r--r--.*hello\.sh/m.test(out(s)) },
      { ask: 'Try to run it.', hint: './hello.sh', answer: ['./hello.sh'], check: (s) => out(s).includes('permission denied') },
      { ask: 'Make it runnable.', hint: 'chmod +x hello.sh', answer: ['chmod +x hello.sh'], check: (s) => !!((s.get('~/projects/hello.sh')?.mode ?? 0) & 0o100) },
      { ask: 'Run it again.', hint: 'Same as before.', answer: ['./hello.sh'], check: (s) => out(s).includes('hello from a script') },
    ],
  },
  {
    id: 'l7',
    title: 'Processes and the machine',
    intro: 'Programs that run are processes, each with a number (PID). When one hangs you can stop it by that number. A few more commands tell you how the machine is doing.',
    keys: [
      ['ps', 'running processes and their PIDs'],
      ['kill PID', 'ask a process to stop'],
      ['free -h', 'memory and swap, in readable units'],
      ['df -h', 'disk space per drive'],
      ['uname -r', 'the kernel version'],
    ],
    tasks: [
      { ask: 'List the running processes.', hint: 'Two letters.', answer: ['ps'], check: (s) => out(s).includes('PID') },
      { ask: 'Something called frozen-app is stuck. Stop it.', hint: 'kill and its PID from the list.', answer: ['kill 4242'], check: (s) => !s.procs.some((p) => p.cmd === 'frozen-app') },
      { ask: 'How much memory is free?', hint: 'free -h', answer: ['free -h'], check: (s) => /^free\b/.test(lastCmd(s)) },
      { ask: 'How full is the disk?', hint: 'df -h', answer: ['df -h'], check: (s) => /^df\b/.test(lastCmd(s)) },
      { ask: 'Which kernel version is this?', hint: 'uname with -r.', answer: ['uname -r'], check: (s) => out(s).includes('7.0.0') },
    ],
  },
  {
    id: 'l8',
    title: 'Variables and PATH',
    intro: 'The shell keeps named values called variables. $NAME puts one into a command. PATH is the list of folders searched when you type a program name, which is why grep works without saying where grep lives.',
    keys: [
      ['echo $HOME', 'print a variable'],
      ['NAME=value', 'set one for this shell (no spaces around =)'],
      ['export NAME=value', 'set it for programs started from this shell too'],
      ['env', 'every variable that is set'],
      ['which grep', 'the file that runs when you type grep'],
    ],
    tasks: [
      { ask: 'Print your home folder using its variable.', hint: 'echo and $HOME', answer: ['echo $HOME'], check: (s) => lastCmd(s).includes('$HOME') && out(s) === HOME },
      { ask: 'Set a variable called GREETING to hello.', hint: 'GREETING=hello, no spaces.', answer: ['GREETING=hello'], check: (s) => s.vars.GREETING === 'hello' },
      { ask: 'Print it.', hint: 'echo $GREETING', answer: ['echo $GREETING'], check: (s) => lastCmd(s).includes('$GREETING') && out(s).includes('hello') },
      { ask: 'Show the folders the shell searches for programs.', hint: 'The variable is PATH.', answer: ['echo $PATH'], check: (s) => out(s) === s.vars.PATH },
      { ask: 'Which file runs when you type grep?', hint: 'which grep', answer: ['which grep'], check: (s) => out(s) === '/usr/bin/grep' },
      { ask: 'List every variable that is set.', hint: 'Three letters, short for environment.', answer: ['env'], check: (s) => /^env\b/.test(lastCmd(s)) && out(s).includes('PATH=') },
    ],
  },
  {
    id: 'l9',
    title: 'Archives',
    intro: 'tar packs a folder into one file, handy for backups and for sending a project somewhere. c creates, t lists, x extracts; z compresses with gzip and f names the file.',
    keys: [
      ['tar -czf out.tar.gz folder', 'pack folder into out.tar.gz'],
      ['tar -tzf out.tar.gz', 'list what is inside'],
      ['tar -xzf out.tar.gz', 'unpack it here'],
    ],
    tasks: [
      { ask: 'Pack the notes folder into notes.tar.gz.', hint: 'tar -czf notes.tar.gz notes', answer: ['tar -czf notes.tar.gz notes'], check: (s) => text(s, '~/notes.tar.gz').startsWith('TAR') },
      { ask: 'List what is inside it, without unpacking.', hint: 't is for list.', answer: ['tar -tzf notes.tar.gz'], check: (s) => out(s).includes('notes/todo.txt') },
      { ask: 'Delete the notes folder.', hint: 'rm -r notes', answer: ['rm -r notes'], check: (s) => !s.get('~/notes') },
      { ask: 'Get it back from the archive.', hint: 'x is for extract.', answer: ['tar -xzf notes.tar.gz'], check: (s) => isFile(s, '~/notes/todo.txt') },
    ],
  },
  {
    id: 'l10',
    title: 'Boss: tidy the logs',
    intro: 'No new commands. The logs folder needs cleaning, and everything you need is from earlier stages. Hints still work, at the usual star cost.',
    keys: [
      ['grep … > file', 'save matching lines'],
      ['mkdir, mv', 'make a folder, move files into it'],
      ['tar -czf', 'pack a folder'],
      ['wc -l', 'count lines'],
    ],
    tasks: [
      { ask: 'Go into the logs folder.', hint: 'cd logs', answer: ['cd logs'], check: (s) => s.cwd === HOME + '/logs' },
      { ask: 'Save the ERROR lines from every .log file here into errors.txt.', hint: 'grep ERROR *.log > errors.txt', answer: ['grep ERROR *.log > errors.txt'], check: (s) => text(s, '~/logs/errors.txt').split('\n').filter((l) => l.includes('ERROR')).length === 3 },
      { ask: 'Make a folder called old and move old.log into it.', hint: 'mkdir old, then mv old.log old', answer: ['mkdir old', 'mv old.log old'], check: (s) => isFile(s, '~/logs/old/old.log') && !s.get('~/logs/old.log') },
      { ask: 'Pack old into old.tar.gz, then delete the old folder.', hint: 'tar -czf old.tar.gz old && rm -r old', answer: ['tar -czf old.tar.gz old && rm -r old'], check: (s) => text(s, '~/logs/old.tar.gz').startsWith('TAR') && !s.get('~/logs/old') },
      { ask: 'How many lines does errors.txt have?', hint: 'wc -l errors.txt', answer: ['wc -l errors.txt'], check: (s) => /^wc\b/.test(lastCmd(s)) && out(s).trim() === '3' },
    ],
  },
]
