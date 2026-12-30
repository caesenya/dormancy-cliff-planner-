const test = require('node:test'), assert = require('node:assert');
const C = require('../engine.js');
const run = (rows, o) => C.plan(rows, { today: '2026-12-30', ...o });
const u = (id, last, extra) => ({ user_id: id, last_approach: last, ...extra });

test('dormant users share one date', () => {
  const r = run([u('a', '2019-01-01'), u('b', '2025-10-01')]);
  assert.deepStrictEqual(r.users.map(x => x.erase_by), ['2028-11-13', '2028-11-13']);
});
test('later activity or rights request moves the clock', () => {
  const r = run([u('a', '2026-06-01'), u('b', '2020-01-01', { last_rights_request: '2026-09-12' })]);
  assert.deepStrictEqual(r.users.map(x => x.erase_by), ['2029-06-01', '2029-09-12']);
});
test('alternative reading', () => {
  assert.equal(run([u('a', '2019-01-01')], { commencement: '2027-05-13' }).users[0].erase_by, '2030-05-13');
});
test('leap day', () => assert.equal(C.addYears(C.parseDate('2028-02-29'), 3).toISOString().slice(0, 10), '2031-02-28'));
test('bad rows are reported', () => {
  const r = run([u('a', '2026-02-30'), u('b', '2027-01-01'), u('c', '2020-01-01'), u('c', '2020-01-01')]);
  assert.equal(r.errors.length, 3);
});
test('notice shorter than 48 hours is refused', () => assert.throws(() => run([], { noticeDays: 1 })));
test('legal hold and formula injection', () => {
  const r = run([u('=1+1', '2020-01-01', { legal_hold: 'yes' })]);
  assert.equal(r.users[0].status, 'legal_review');
  assert.match(C.toCSV(r.users), /\n'=1\+1,/);
});
test('what-if moves only the requested share and leaves the plan alone', () => {
  const { users } = run(Array.from({ length: 10 }, (_, i) => u('u' + i, '2020-01-01')));
  const after = C.whatIf(users, 30, '2026-12-30');
  assert.equal(after.filter(x => x.erase_by !== '2028-11-13').length, 3);
  assert.ok(users.every(x => x.erase_by === '2028-11-13'));
});
