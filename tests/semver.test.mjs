import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVersion, computeNext } from '../assets/js/semver.js';
const c = (type, breaking=false, extra={}) => ({ type, breaking, subject:`${type} change`, hash:'abc1234', excluded:false, ...extra });

test('parseVersion accepts v-prefix and prerelease, rejects junk', () => {
  assert.deepEqual(parseVersion('v1.4.2'), {major:1,minor:4,patch:2,pre:''});
  assert.equal(parseVersion('1.0.0-beta.1').pre, 'beta.1');
  assert.equal(parseVersion('banana'), null); assert.equal(parseVersion('1.2'), null);
});
test('breaking -> major, resets minor/patch', () => {
  const r = computeNext('1.4.2', [c('feat', true), c('fix')]);
  assert.equal(r.next, '2.0.0'); assert.equal(r.bump, 'major');
});
test('feat -> minor, fix/perf -> patch', () => {
  assert.equal(computeNext('1.4.2', [c('feat')]).next, '1.5.0');
  assert.equal(computeNext('1.4.2', [c('fix')]).next, '1.4.3');
  assert.equal(computeNext('1.4.2', [c('perf')]).next, '1.4.3');
});
test('pre-1.0 rules: breaking -> minor, feat -> patch (toggle on)', () => {
  assert.equal(computeNext('0.4.2', [c('feat', true)]).next, '0.5.0');
  assert.equal(computeNext('0.4.2', [c('feat')]).next, '0.4.3');
});
test('pre-1.0 rules off: breaking on 0.x -> major', () => {
  assert.equal(computeNext('0.4.2', [c('feat', true)], {preOneRules:false}).next, '1.0.0');
});
test('docs/chore only: patch by default, none when configured', () => {
  assert.equal(computeNext('1.4.2', [c('docs')]).next, '1.4.3');
  const r = computeNext('1.4.2', [c('chore')], {choreBump:'none'});
  assert.equal(r.next, '1.4.2'); assert.equal(r.bump, 'none');
});
test('excluded commits do not force a bump', () => {
  assert.equal(computeNext('1.4.2', [c('feat', true, {excluded:true}), c('fix')]).next, '1.4.3');
});
test('explanation trail cites the deciding commits', () => {
  const r = computeNext('1.4.2', [c('feat'), c('fix')]);
  assert.equal(r.reasons.length, 1); assert.match(r.reasons[0].why, /feature/);
});
test('invalid current version returns an error, not a guess', () => {
  assert.ok(computeNext('x.y', [c('feat')]).error);
});
test('prerelease suffix is dropped on bump', () => {
  assert.equal(computeNext('1.0.0-beta.1', [c('fix')]).next, '1.0.1');
});
