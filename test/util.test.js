import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialsFrom } from '../js/util.js';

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
