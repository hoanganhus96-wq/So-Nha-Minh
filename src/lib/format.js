// Định dạng tiền và ngày. Tiền luôn là số nguyên VNĐ, ngày luôn là chuỗi "YYYY-MM-DD" theo giờ máy.

const comma = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const money = (n) => (n < 0 ? '−' : '') + comma(n);
export const vnd = (n) => money(n) + ' ₫';

/** Rút gọn cho biểu đồ và chỗ hẹp: 1,250,000 -> "1.3tr" */
export function short(n) {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  const trim = (x) => String(Math.round(x * 10) / 10);
  if (a >= 1e9) return s + trim(a / 1e9) + ' tỷ';
  if (a >= 1e6) return s + trim(a / 1e6) + 'tr';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'k';
  return s + a;
}

/** Đọc số bằng chữ ngắn gọn để soát lỗi thừa/thiếu số 0: 1250000 -> "1 triệu 250 nghìn đồng" */
export function inWords(n) {
  if (!n) return '';
  const parts = [];
  const ty = Math.floor(n / 1e9);
  const tr = Math.floor((n % 1e9) / 1e6);
  const ng = Math.floor((n % 1e6) / 1e3);
  const d = n % 1e3;
  if (ty) parts.push(`${comma(ty)} tỷ`);
  if (tr) parts.push(`${tr} triệu`);
  if (ng) parts.push(`${ng} nghìn`);
  if (d) parts.push(String(d));
  return parts.join(' ') + ' đồng';
}

const MAX = 999_999_999_999;

/** Hiểu cả cách gõ tắt trên máy tính: "50k" = 50,000 và "2t" / "2tr" = 2,000,000 */
export function parseMoney(text) {
  const s = String(text).toLowerCase();
  const digits = Number(s.replace(/\D/g, '') || 0);
  const mul = /t/.test(s) ? 1e6 : /[kn]/.test(s) ? 1e3 : 1;
  return Math.min(digits * mul, MAX);
}

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(new Date());
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const monthOf = (iso) => iso.slice(0, 7);
export const shiftMonth = (ym, by) => {
  const [y, m] = ym.split('-').map(Number);
  return toISO(new Date(y, m - 1 + by, 1)).slice(0, 7);
};
export const daysInMonth = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const monthLabel = (ym) => `Tháng ${Number(ym.slice(5))}, ${ym.slice(0, 4)}`;
export const dmy = (iso) => iso.split('-').reverse().join('/');

const WEEKDAY = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export function dayLabel(iso) {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (iso === today()) return 'Hôm nay';
  if (iso === toISO(y)) return 'Hôm qua';
  return `${WEEKDAY[fromISO(iso).getDay()]}, ${dmy(iso)}`;
}

/** Bỏ dấu để gõ "di cho" vẫn tìm ra "Đi chợ" */
export const plain = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
