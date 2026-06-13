import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialsFrom } from '../js/util.js';
import { colorFor, validateUrl, nextSortOrder, filterTasksByMember, safeColor, escapeHtml } from '../js/util.js';

test('initialsFrom: two words → first letters', () => {
  assert.equal(initialsFrom('John Doe'), 'JD');
});
test('initialsFrom: one word → first two letters', () => {
  assert.equal(initialsFrom('Austin'), 'AU');
});
test('initialsFrom: empty/garbage → ?', () => {
  assert.equal(initialsFrom(''), '?');
  assert.equal(initialsFrom(null), '?');
});
test('initialsFrom: all-whitespace → ?', () => {
  assert.equal(initialsFrom('   '), '?');
});
test('initialsFrom: single character → that char', () => {
  assert.equal(initialsFrom('Z'), 'Z');
});

test('colorFor: stable + deterministic for same id', () => {
  assert.equal(colorFor('abc'), colorFor('abc'));
  assert.match(colorFor('abc'), /^#[0-9a-f]{6}$/i);
});

test('validateUrl: accepts http(s), rejects junk, allows empty', () => {
  assert.equal(validateUrl(''), true);            // optional field
  assert.equal(validateUrl('https://x.io'), true);
  assert.equal(validateUrl('not a url'), false);
});

test('nextSortOrder: returns max+1000 (or 1000 when empty)', () => {
  assert.equal(nextSortOrder([]), 1000);
  assert.equal(nextSortOrder([{ sort_order: 1000 }, { sort_order: 3000 }]), 4000);
});

test('filterTasksByMember: null shows all; id filters', () => {
  const tasks = [{ assignee_id: 'a' }, { assignee_id: 'b' }];
  assert.equal(filterTasksByMember(tasks, null).length, 2);
  assert.equal(filterTasksByMember(tasks, 'a').length, 1);
});

test('safeColor: passes hex, rejects css injection', () => {
  assert.equal(safeColor('#7c5cff'), '#7c5cff');
  assert.equal(safeColor('#fff'), '#fff');
  assert.equal(safeColor('red;background:url(x)'), '#888888');
  assert.equal(safeColor(''), '#888888');
});

test('escapeHtml: escapes html metacharacters; null → empty', () => {
  assert.equal(escapeHtml('<b>"x"&y'), '&lt;b&gt;&quot;x&quot;&amp;y');
  assert.equal(escapeHtml(null), '');
});
