// Toàn bộ phép tính tài chính của app. Hàm thuần, không phụ thuộc giao diện (xem tests/finance.test.js).
import { GROUPS, SAVING, WITHDRAW, groupOf } from './categories.js';
import { monthOf, shiftMonth, daysInMonth, today } from './format.js';

const sum = (list, f = (t) => t.amount) => list.reduce((a, t) => a + f(t), 0);

/** Số dư hiện tại từng ví = số dư ban đầu + mọi giao dịch từ trước tới nay. */
export function balances(txs, opening) {
  const b = { chong: opening?.chong || 0, vo: opening?.vo || 0 };
  for (const t of txs) {
    if (t.type === 'thu') b[t.wallet] += t.amount;
    else b[t.wallet] -= t.amount;
    if (t.type === 'chuyen') b[t.toWallet] += t.amount;
  }
  return b;
}

export const isIncome = (t) => t.type === 'thu' && t.cat !== WITHDRAW;
export const isSpend = (t) => t.type === 'chi' && groupOf(t) !== SAVING;
export const isSaving = (t) => t.type === 'chi' && groupOf(t) === SAVING;

/**
 * Tổng kết một tháng.
 * - spend: chi tiêu thật, KHÔNG gồm tiền gửi tiết kiệm/đầu tư (tiền đó vẫn là của mình).
 * - rate: tỷ lệ tiết kiệm = (thu − chi) / thu.
 */
export function monthSummary(txs, ym) {
  const list = txs.filter((t) => monthOf(t.date) === ym);
  const income = sum(list.filter(isIncome));
  const spend = sum(list.filter(isSpend));
  const saved = sum(list.filter(isSaving));
  const groups = Object.fromEntries(GROUPS.map((g) => [g.id, sum(list.filter((t) => groupOf(t) === g.id))]));
  const shared = sum(list.filter((t) => isSpend(t) && t.purpose === 'chung'));
  return {
    list, income, spend, saved, groups, shared, personal: spend - shared,
    rate: income > 0 ? (income - spend) / income : null,
  };
}

/** So sánh hai vợ chồng trong tháng. */
export function byPerson(list, who) {
  const mine = list.filter((t) => t.who === who);
  const spends = mine.filter(isSpend);
  const shared = sum(spends.filter((t) => t.purpose === 'chung'));
  // Góp tiết kiệm trong tháng, đã trừ phần rút ra
  const saved = sum(mine.filter(isSaving)) - sum(mine.filter((t) => t.cat === WITHDRAW));
  return { income: sum(mine.filter(isIncome)), shared, saved, personal: sum(spends) - shared };
}

/** Xanh dưới 70%, vàng 70–90%, đỏ trên 90%. */
export function budgetState(spent, budget) {
  if (!budget) return { pct: null, level: 'none' };
  const pct = (spent / budget) * 100;
  return { pct, level: pct > 90 ? 'red' : pct >= 70 ? 'yellow' : 'green' };
}

/** reserved: khoản cố định chưa trả, phải chừa ra trước khi chia theo ngày. */
/** Phần ngân sách chi tiêu còn lại và mức nên chi mỗi ngày (không tính nhóm tiết kiệm). */
export function pace(summary, budgets, ym, reserved = 0) {
  const ids = GROUPS.filter((g) => g.id !== SAVING && budgets[g.id] > 0).map((g) => g.id);
  if (!ids.length) return null;
  const left = sum(ids, (id) => budgets[id] - summary.groups[id]);
  const now = today();
  if (monthOf(now) !== ym) return { left, days: 0, perDay: 0 };
  const days = daysInMonth(ym) - Number(now.slice(8)) + 1;
  return { left, days, perDay: Math.max(0, (left - reserved) / days) };
}

export function suggestBudgets(txs, ym) {
  const months = [1, 2, 3].map((i) => monthSummary(txs, shiftMonth(ym, -i))).filter((m) => m.list.length);
  if (!months.length) return null;
  return Object.fromEntries(
    GROUPS.map((g) => [g.id, Math.ceil(sum(months, (m) => m.groups[g.id]) / months.length / 100000) * 100000]),
  );
}

export function goalProgress(goal, txs) {
  const linked = txs.filter((t) => t.goalId === goal.id);
  const saved = (goal.initial || 0) + sum(linked, (t) => (t.type === 'thu' ? -t.amount : t.amount));
  const pct = goal.target ? Math.max(0, (saved / goal.target) * 100) : 0;
  let perMonth = null;
  let monthsLeft = null;
  if (goal.deadline && saved < goal.target) {
    const [y, m] = today().split('-').map(Number);
    const [ty, tm] = goal.deadline.split('-').map(Number);
    monthsLeft = (ty - y) * 12 + (tm - m);
    perMonth = monthsLeft > 0 ? Math.ceil((goal.target - saved) / monthsLeft / 1000) * 1000 : null;
  }
  return { saved, pct, left: Math.max(0, goal.target - saved), perMonth, monthsLeft };
}

/** Các khoản hay lặp lại, để nhập bằng một chạm. */
export function frequent(txs, who, n = 6) {
  const seen = new Map();
  const recent = txs.filter((t) => t.type === 'chi' && !t.goalId && t.who === who && isSpend(t)).sort(newestFirst).slice(0, 120);
  for (const t of recent) {
    const key = t.cat + '|' + (t.note || '').toLowerCase();
    const e = seen.get(key);
    if (e) e.count++;
    else seen.set(key, { t, count: 1 });
  }
  return [...seen.values()].filter((e) => e.count > 1).sort((a, b) => b.count - a.count).slice(0, n).map((e) => e.t);
}

/** Danh mục dùng nhiều đứng trước. */
export function rankCats(cats, txs) {
  const use = {};
  for (const t of [...txs].sort(newestFirst).slice(0, 200)) use[t.cat] = (use[t.cat] || 0) + 1;
  return [...cats].sort((a, b) => (use[b.id] || 0) - (use[a.id] || 0));
}

export const newestFirst = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0));
