// node gnome/extensions/tty@aiyu.local/test.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatRate, parseShortcuts, pickDirectional, shortAppName} from './util.js';

assert.equal(shortAppName('Google Chrome'), 'chrome');
assert.equal(shortAppName('Visual Studio Code'), 'code');
assert.equal(shortAppName(null), '?');
assert.equal(formatRate(2048), '0.00 MB/s');
assert.equal(formatRate(20 * 1024), '0.02 MB/s');
assert.equal(formatRate(3.5 * 1024 * 1024), '3.50 MB/s');

const cur = {x: 500, y: 500};
const left = {x: 100, y: 500}, right = {x: 900, y: 520}, farRightAbove = {x: 700, y: 100};
assert.equal(pickDirectional(cur, [left, right, farRightAbove], 1), right);
assert.equal(pickDirectional(cur, [left, right], -1), left);
assert.equal(pickDirectional(cur, [left], 1), null);

const md = readFileSync(new URL('../../../shortcut.md', import.meta.url), 'utf8');
const sections = parseShortcuts(md);
assert.ok(sections.length >= 5);
assert.deepEqual(sections[0].rows[0], ['Super+Return', 'Terminal (GNOME Terminal)']);
assert.ok(sections.every(s => s.rows.every(([k, a]) => k && a && !k.includes('---'))));
console.log('tty tests ok');
