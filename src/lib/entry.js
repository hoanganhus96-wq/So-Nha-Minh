// Phần dùng chung giữa form nhập tay và nhập bằng giọng nói.
import { SAVING, WITHDRAW, groupOf } from './categories.js';
import { newestFirst } from './finance.js';
import { newId, today } from './format.js';

export const otherOf = (who) => (who === 'chong' ? 'vo' : 'chong');

/** Giá trị chọn sẵn: tiền ra vào ví của chính người chi/thu. */
export const defaults = (type, who) => ({ wallet: who, who, purpose: 'chung', toWallet: type === 'chuyen' ? otherOf(who) : undefined });

/** Lần gần nhất người này ghi danh mục này là việc chung hay riêng. */
export const usualPurpose = (txs, who, cat) =>
  [...txs].sort(newestFirst).find((t) => t.type === 'chi' && t.who === who && t.cat === cat)?.purpose || 'chung';

/** Dựng bản ghi hoàn chỉnh từ dữ liệu đang nhập. */
export function buildTx(d) {
  const t = {
    id: d.id || d.newId || newId(), type: d.type, amount: d.amount, date: d.date || today(), note: (d.note || '').trim(),
    cat: d.type === 'chuyen' ? 'chuyen' : d.cat, wallet: d.wallet, who: d.who, purpose: d.type === 'chuyen' ? 'chung' : d.purpose,
    createdAt: d.createdAt ?? (d.id ? 0 : Date.now()), // sửa thì giữ nguyên, bản online dựa vào mốc này để tìm lại bản ghi
  };
  if (d.type === 'chuyen') t.toWallet = d.toWallet;
  if (d.goalId && (groupOf(t) === SAVING || t.cat === WITHDRAW)) t.goalId = d.goalId;
  return t;
}
