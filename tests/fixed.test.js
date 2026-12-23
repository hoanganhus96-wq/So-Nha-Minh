import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTx } from '../src/lib/entry.js';
import { dueNow, firstMonth, fixedTx, suggestFixed, unpaid } from '../src/lib/fixed.js';

const f = { id: 'a', name: 'Tiền nhà', cat: 'nha', amount: 7e6, day: 31, who: 'chong', purpose: 'chung', since: '2026-01' };
const days = (now, tx = {}, x = f) => dueNow([x], tx, now).map((d) => [d.ym, d.days]);
test('nhắc đúng ngày, tháng ngắn, quá hạn sang tháng sau', () => {
  assert.deepEqual(days('2026-02-24', { 'cd-a-2026-01': 1 }), []);
  assert.deepEqual(days('2026-02-25'), [['2026-02', 3]]);
  assert.deepEqual(days('2026-02-28'), [['2026-02', 0]]);
  assert.deepEqual(days('2026-03-05'), [['2026-02', -5]]);
  assert.deepEqual(days('2026-03-11'), []);
  assert.deepEqual(days('2026-01-05'), []);
  assert.deepEqual(days('2026-02-28', {}, { ...f, skip: '2026-02' }), []);
});
test('đã trả thì thôi nhắc, hai máy cùng bấm ra một giao dịch', () => {
  const a = buildTx(fixedTx(f, '2026-02', '2026-02-28'));
  const b = buildTx(fixedTx(f, '2026-02', '2026-02-28'));
  assert.deepEqual(a, b);
  assert.match(a.id, /^[\w-]{1,80}$/);
  assert.deepEqual(days('2026-02-28', { [a.id]: a }), []);
  assert.equal(unpaid([f], {}, '2026-02-10', { thietyeu: 1 }), 7e6);
  assert.equal(unpaid([f], { [a.id]: a }, '2026-02-10', { thietyeu: 1 }), 0);
  assert.equal(unpaid([f], {}, '2026-02-10', {}), 0);
});
test('tháng bắt đầu và gợi ý từ sổ', () => {
  assert.equal(firstMonth(5, '2026-12-23'), '2027-01');
  assert.equal(firstMonth(23, '2026-12-23'), '2026-12');
  const t = (note, date, amount = 1e6) => ({ type: 'chi', cat: 'nha', note, date, amount, who: 'vo', purpose: 'chung' });
  const txs = [t('Thuê nhà', '2026-11-06'), t('Thuê nhà', '2026-12-05', 2e6), t('Đi chợ', '2026-12-05'), t('Đi chợ', '2026-12-09'), t('Đi chợ', '2026-11-09')];
  assert.deepEqual(suggestFixed(txs, [], '2026-12-23').map((x) => [x.name, x.amount, x.day]), [['Thuê nhà', 2e6, 5]]);
  assert.deepEqual(suggestFixed(txs, [{ ...f, name: 'thuê nhà' }], '2026-12-23'), []);
});
