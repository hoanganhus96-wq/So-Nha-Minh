// Khoản cố định hằng tháng: khai báo một lần, đến ngày app nhắc, bấm "Đã trả" là ghi thành giao dịch.
// Mỗi khoản: { id, name, cat, amount, day, who, purpose, since: 'YYYY-MM', skip: 'YYYY-MM' }, nằm trong cài đặt của sổ.
import { CATS, SAVING, groupOf } from './categories.js';
import { daysInMonth, monthOf, plain, shiftMonth } from './format.js';

const SOON = 3; // nhắc trước 3 ngày
const LATE = 10; // tháng trước chưa trả thì còn nhắc tới ngày 10 tháng sau
const list = (fixed) => (Array.isArray(fixed) ? fixed.filter((f) => f && typeof f.id === 'string' && f.amount > 0) : []);

/** Mã giao dịch cố định theo khoản và tháng, nên hai máy cùng bấm "Đã trả" cũng chỉ thành một khoản. */
export const paidId = (f, ym) => `cd-${f.id}-${ym}`;
const dueDate = (f, ym) => `${ym}-${String(Math.min(f.day, daysInMonth(ym))).padStart(2, '0')}`;
const waiting = (f, ym, tx) => (f.since || '') <= ym && f.skip !== ym && !tx[paidId(f, ym)];
const gap = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);

/** Các khoản cần nhắc hôm nay: [{ f, ym, days }], days = số ngày còn lại, âm là đã quá hạn. */
export function dueNow(fixed, tx, now) {
  const cur = monthOf(now);
  const months = Number(now.slice(8)) <= LATE ? [shiftMonth(cur, -1), cur] : [cur];
  return months.flatMap((ym) => list(fixed).filter((f) => waiting(f, ym, tx)).map((f) => ({ f, ym, days: gap(dueDate(f, ym), now) })))
    .filter((x) => x.days <= SOON).sort((a, b) => a.days - b.days);
}

/** Tiền cố định của tháng này chưa trả, tính trên các mục có đặt ngân sách. */
export const unpaid = (fixed, tx, now, budgets) => list(fixed)
  .filter((f) => { const g = groupOf({ type: 'chi', cat: f.cat }); return waiting(f, monthOf(now), tx) && g !== SAVING && budgets[g] > 0; })
  .reduce((a, f) => a + f.amount, 0);

/** Giao dịch điền sẵn cho một khoản. createdAt suy từ tháng để hai máy ghi vào cùng một chỗ. */
export const fixedTx = (f, ym, now) => ({
  newId: paidId(f, ym), createdAt: Date.parse(`${ym}-01`), type: 'chi', cat: f.cat, amount: f.amount, note: f.name, who: f.who, wallet: f.who, purpose: f.purpose, date: now,
});

/** Khoản mới bắt đầu nhắc từ tháng nào: đã qua ngày trả thì từ tháng sau. */
export const firstMonth = (day, now) => (day < Number(now.slice(8)) ? shiftMonth(monthOf(now), 1) : monthOf(now));

/** Gợi ý từ sổ: khoản chi có đúng một lần trong mỗi tháng ở ít nhất 2 tháng gần đây. */
export function suggestFixed(txs, fixed, now) {
  const cur = monthOf(now);
  const have = new Set(list(fixed).map((f) => plain(f.name)));
  const by = new Map();
  for (const t of txs) {
    if (t.type !== 'chi' || !t.note || t.goalId || t.amount < 50000 || monthOf(t.date) < shiftMonth(cur, -3)) continue;
    const k = plain(t.note);
    if (have.has(k)) continue;
    by.set(k, [...(by.get(k) || []), t]);
  }
  return [...by.values()].filter((l) => {
    const months = l.map((t) => monthOf(t.date));
    const days = l.map((t) => Number(t.date.slice(8)));
    return l.length >= 2 && new Set(months).size === l.length && months.some((m) => m >= shiftMonth(cur, -1)) && Math.max(...days) - Math.min(...days) <= 5 && CATS.some((c) => c.id === l[0].cat);
  }).map((l) => l.sort((a, b) => (a.date < b.date ? 1 : -1))[0]).sort((a, b) => b.amount - a.amount).slice(0, 6)
    .map((t) => ({ name: t.note, cat: t.cat, amount: t.amount, day: Number(t.date.slice(8)), who: t.who, purpose: t.purpose }));
}
