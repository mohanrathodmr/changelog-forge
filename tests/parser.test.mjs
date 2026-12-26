import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommits, extractCredits, creditsMarkdown, groupFor } from '../assets/js/parser.js';

test('parses git log --oneline with hash, type, scope', () => {
  const [c] = parseCommits('a1b2c3d feat(parser): support oneline input');
  assert.equal(c.hash, 'a1b2c3d'); assert.equal(c.type, 'feat');
  assert.equal(c.scope, 'parser'); assert.equal(c.subject, 'support oneline input');
  assert.equal(c.group, 'features'); assert.equal(c.breaking, false);
});
test('feat! marks breaking and groups as breaking', () => {
  const [c] = parseCommits('e4f5a6b feat!: drop Node 16');
  assert.equal(c.breaking, true); assert.equal(c.group, 'breaking');
});
test('fix/perf/docs/chore map to their groups', () => {
  const cs = parseCommits('1111111 fix: a\n2222222 perf: b\n3333333 docs: c\n4444444 chore: d');
  assert.deepEqual(cs.map(c=>c.group), ['fixes','performance','docs','chores']);
});
test('plain lines become untyped chore-group commits', () => {
  const cs = parseCommits('Improved onboarding copy\n- Fixed a typo in settings');
  assert.equal(cs.length, 2); assert.equal(cs[0].type, ''); assert.equal(cs[1].subject, 'Fixed a typo in settings');
});
test('empty and comment input parse to nothing', () => {
  assert.deepEqual(parseCommits(''), []); assert.deepEqual(parseCommits('# just a note\n'), []);
});
test('full git log: author, BREAKING CHANGE, co-author', () => {
  const log = `commit 9f31ac2e77b04d1a\nAuthor: Mohan Rathod <m@example.com>\nDate: Mon Dec 22 2026\n\n    feat(api)!: rename endpoint\n\n    BREAKING CHANGE: update base path.\n    Co-authored-by: Pawan Rathod <p@example.com>`;
  const [c] = parseCommits(log);
  assert.equal(c.author, 'Mohan Rathod'); assert.equal(c.breaking, true);
  assert.deepEqual(c.coAuthors, ['Pawan Rathod']); assert.equal(c.hash, '9f31ac2e77b0');
});
test('credits count authors + co-authors, skip excluded', () => {
  const cs = parseCommits(`commit aaaaaaa1111\nAuthor: Ana <a@x>\n\n    feat: one\n\n    Co-authored-by: Ben <b@x>\n\ncommit bbbbbbb2222\nAuthor: Ana <a@x>\n\n    fix: two`);
  const credits = extractCredits(cs);
  assert.equal(credits[0].name, 'Ana'); assert.equal(credits[0].total, 2);
  assert.equal(credits.find(c=>c.name==='Ben').coAuthored, 1);
  cs[1].excluded = true;
  assert.equal(extractCredits(cs).find(c=>c.name==='Ana').total, 1);
});
test('creditsMarkdown lists contributors', () => {
  const md = creditsMarkdown([{name:'Ana',commits:2,coAuthored:1,total:3}]);
  assert.match(md, /## Contributors/); assert.match(md, /Ana — 3 contributions \(1 co-authored\)/);
  assert.equal(creditsMarkdown([]), '');
});
test('groupFor: breaking wins over type', () => {
  assert.equal(groupFor('fix', true), 'breaking'); assert.equal(groupFor('unknown', false), 'chores');
});
