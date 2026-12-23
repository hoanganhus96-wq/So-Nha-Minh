import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { balances, monthSummary, byPerson, budgetState, goalProgress } from '../src/lib/finance.js';
import { money, parseMoney, inWords, plain, shiftMonth, monthOf, today, short } from '../src/lib/format.js';
import * as categories from '../src/lib/categories.js';
import { foldAll, foldOpening } from '../src/lib/legacy.js';
import { sampleData } from '../src/lib/sample.js';
import { toCSV, toXLSX, toJSON, readBackup, monthText } from '../src/lib/export.js';

const { applyContent } = categories;
const T = (o) => ({ id: 'x', note: '', purpose: 'chung', date: '2026-12-10', ...o });
const raw = [
  T({ type: 'thu', cat: 'luong', amount: 20e6, who: 'chong', wallet: 'chong' }),
  T({ type: 'thu', cat: 'thuong', amount: 5e6, who: 'vo', wallet: 'chung' }), // ba dòng có 'chung' là sổ của bản cũ
  T({ type: 'chuyen', amount: 15e6, who: 'chong', wallet: 'chong', toWallet: 'chung' }),
  T({ type: 'chi', cat: 'dicho', amount: 3e6, who: 'vo', wallet: 'chung' }),
  T({ type: 'chuyen', amount: 10e6, who: 'chong', wallet: 'chong', toWallet: 'vo' }),
  T({ type: 'chi', cat: 'xang', amount: 200e3, who: 'chong', wallet: 'chong' }),
  T({ type: 'chi', cat: 'caphe', amount: 100e3, who: 'chong', wallet: 'chong', purpose: 'rieng' }),
  T({ type: 'chi', cat: 'guitk', amount: 4e6, who: 'vo', wallet: 'vo', goalId: 'g' }),
  T({ type: 'thu', cat: 'ruttk', amount: 1e6, who: 'vo', wallet: 'vo', goalId: 'g' }),
  T({ type: 'chi', cat: 'dicho', amount: 9e6, who: 'vo', wallet: 'vo', date: '2026-11-30' }),
];
const list = foldAll(raw);

test('số dư từng ví, sổ cũ có Quỹ chung không mất tiền', () => {
  const b = balances(list, foldOpening({ chung: 10e6, chong: 1e6, vo: 2e6 }));
  assert.deepEqual(b, { chong: 11e6 + 20e6 - 10e6 - 300e3, vo: 2e6 + 5e6 - 3e6 + 10e6 - 4e6 + 1e6 - 9e6 });
  assert.equal(b.chong + b.vo, 13e6 + 25e6 - 3.3e6 - 9e6 - 3e6);
});
test('tổng kết tháng: tiết kiệm không tính là chi, rút tiết kiệm không tính là thu', () => {
  const m = monthSummary(list, '2026-12');
  assert.equal(m.income, 25e6);
  assert.equal(m.spend, 3.3e6);
  assert.equal(m.saved, 4e6);
  assert.equal(m.personal, 100e3);
  assert.equal(Math.round(m.rate * 1000), 868);
  assert.equal(monthSummary([], '2026-12').rate, null);
});
test('so sánh hai người', () => {
  const m = monthSummary(list, '2026-12');
  assert.deepEqual(byPerson(m.list, 'chong'), { income: 20e6, shared: 200e3, saved: 0, personal: 100e3 });
  assert.deepEqual(byPerson(m.list, 'vo'), { income: 5e6, shared: 3e6, saved: 3e6, personal: 0 });
});
test('đổi tên, thêm, ẩn mục ngân sách', () => {
  applyContent({
    groups: [{ id: 'thietyeu', name: 'Tiền phải đóng' }, { id: 'moi', name: 'Thú cưng' }],
    cats: [{ id: 'dicho', name: 'Đi chợ', group: 'moi', hidden: true }, { id: 'meo', name: 'Cho mèo', group: 'moi' }, { id: 'guitk', name: 'Ống heo', group: 'moi' }],
  });
  assert.deepEqual(categories.GROUPS.map((g) => g.name), ['Tiền phải đóng', 'Thú cưng', 'Tiết kiệm & đầu tư']);
  const m = monthSummary([...list, T({ type: 'chi', cat: 'meo', amount: 5e4, who: 'vo', wallet: 'vo' })], '2026-12');
  assert.equal(m.groups.moi, 3e6 + 5e4 + 3e5); // đi chợ đã ẩn vẫn được cộng, xăng và cà phê thuộc mục đã xóa nên dồn về mục cuối
  assert.equal(m.groups.tietkiem, 4e6);
  assert.equal(m.spend, 3.35e6);
  assert.ok(!categories.CATS.some((c) => c.id === 'dicho'));
  applyContent(null);
  assert.equal(categories.GROUPS.length, 6);
});
test('ngưỡng màu ngân sách', () => {
  const lv = (s) => budgetState(s, 100).level;
  assert.deepEqual([0, 69.9, 70, 90, 90.1, 140].map(lv), ['green', 'green', 'yellow', 'yellow', 'red', 'red']);
  assert.equal(budgetState(5, 0).level, 'none');
});
test('mục tiêu cộng cả góp và rút', () => assert.equal(goalProgress({ id: 'g', target: 10e6, initial: 2e6 }, list).saved, 5e6));
test('định dạng', () => {
  assert.equal(money(1250000), '1,250,000');
  assert.equal(money(-5000), '−5,000');
  assert.equal(parseMoney('1,250,000'), 1250000);
  assert.equal(parseMoney('50k'), 50000);
  assert.equal(parseMoney('2tr'), 2000000);
  assert.equal(inWords(1250000), '1 triệu 250 nghìn đồng');
  assert.equal(short(1250000), '1.3tr');
  assert.equal(plain('Đi chợ'), 'di cho');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
});
test('dữ liệu mẫu hợp lệ, không có ví âm', () => {
  const s = sampleData();
  const txs = Object.values(s.tx);
  assert.ok(txs.every((t) => t.date <= today() && t.amount > 0 && t.who === t.wallet));
  const b = balances(txs, s.settings.opening);
  console.log('số dư mẫu', b, 'giao dịch', txs.length);
  for (const i of [5, 4, 3, 2, 1, 0]) { const m = monthSummary(txs, shiftMonth(monthOf(today()), -i)); console.log(m.income, m.spend, m.saved, m.rate, m.groups); }
  assert.ok(Object.values(b).every((x) => x > 0));
});
test('xuất và nhập lại', () => {
  const s = sampleData();
  const txs = Object.values(s.tx);
  assert.deepEqual(readBackup(toJSON(s)).tx, s.tx);
  assert.throws(() => readBackup('{"a":1}'));
  const evil = [T({ type: 'chi', cat: 'khac', amount: 1000, who: 'vo', wallet: 'vo', note: '=1+1, "a"' })];
  assert.ok(toCSV(evil, s.settings.names).endsWith(`"'=1+1, ""a"""`));
  if (process.env.OUT) {
    writeFileSync(process.env.OUT + '/t.csv', toCSV(txs, s.settings.names));
    writeFileSync(process.env.OUT + '/t.xlsx', toXLSX(txs, s.settings.names));
    writeFileSync(process.env.OUT + '/t.txt', monthText({ txs, goals: Object.values(s.goals), settings: s.settings }, monthOf(today())));
  }
});
