// Hiểu câu nói tiếng Việt thành giao dịch. Chạy hoàn toàn trên máy, không gửi đi đâu.
//   "hôm qua đi chợ 150 nghìn, đổ xăng tám chục ví chồng"
//   -> [{ Đi chợ, 150,000, hôm qua }, { Đổ xăng, 80,000, Ví Chồng, hôm qua }]
// Muốn app hiểu thêm từ mới thì thêm vào KEYWORDS bên dưới.
import { CATS } from './categories.js';
import { otherOf, usualPurpose } from './entry.js';
import { newestFirst } from './finance.js';
import { fromISO, plain, toISO, today } from './format.js';

const KEYWORDS = {
  nha: 'tiền nhà, thuê nhà, tiền phòng, tiền trọ, thuê trọ, trả góp nhà, vay mua nhà, phí chung cư, phí quản lý',
  diennuoc: 'tiền điện, điện nước, tiền nước, hóa đơn điện, hóa đơn nước, điện, bình ga, gas',
  internet: 'internet, wifi, tiền mạng, cáp quang, nạp thẻ, thẻ điện thoại, nạp điện thoại, tiền điện thoại, cước, truyền hình, netflix, 4g, 5g',
  bome: 'bố mẹ, ba mẹ, cha mẹ, ông bà, biếu, cho mẹ, cho bố, gửi mẹ, gửi bố, bà ngoại, bà nội, ông ngoại, ông nội, nhà nội, nhà ngoại',
  dicho: 'đi chợ, chợ, rau, thịt, cá, trứng, trái cây, hoa quả, gạo, tôm, thực phẩm, nước mắm',
  sieuthi: 'siêu thị, winmart, vinmart, coopmart, co opmart, big c, lotte mart, aeon, bách hóa xanh, tạp hóa, cửa hàng tiện lợi, circle k, nước giặt, nước rửa chén, nước rửa bát, giấy vệ sinh, dầu gội, kem đánh răng',
  anuong: 'ăn uống, ăn sáng, ăn trưa, ăn tối, ăn vặt, cơm, cơm trưa, phở, bún, bánh mì, bánh, xôi, cháo, mì, hủ tiếu, đồ ăn, grabfood, shopeefood',
  xang: 'xăng, đổ xăng, gửi xe, vé xe, giữ xe, grab, taxi, xe ôm, xe buýt, phí cầu đường, rửa xe, vé tàu',
  con: 'sữa, bỉm, tã, đồ chơi, cho con, cho bé, đồ cho con, quần áo cho con, quần áo cho bé, đồ sơ sinh',
  hoc: 'học phí, tiền học, học thêm, sách vở, mầm non, khóa học, đóng học, tiền trường',
  suckhoe: 'khám bệnh, khám, bác sĩ, thuốc, mua thuốc, nha khoa, tiêm, tiêm phòng, vắc xin, phòng khám, gym, vitamin, khẩu trang',
  baohiem: 'bảo hiểm',
  caphe: 'cà phê, cafe, cà phê sáng, trà sữa, trà đá, trà, highlands, starbucks, phúc long, nước mía, sinh tố, nước ép',
  anngoai: 'ăn ngoài, nhà hàng, ăn lẩu, lẩu, đồ nướng, buffet, nhậu, bia, pizza, karaoke, xem phim, gà rán, đi ăn',
  hieuhi: 'đám cưới, mừng cưới, đám ma, đám tang, phúng viếng, thôi nôi, đầy tháng, sinh nhật, mua quà, quà, lì xì, mừng tuổi, từ thiện, đám giỗ, tân gia, hiếu hỉ',
  dulich: 'du lịch, vé máy bay, khách sạn, đặt phòng, homestay, resort, tour',
  muasam: 'mua sắm, quần áo, giày, dép, túi xách, mỹ phẩm, son, shopee, lazada, tiki, tiktok, váy, áo, quần, mua điện thoại, cắt tóc, làm tóc, gội đầu, làm nail, làm móng, đồng hồ',
  guitk: 'tiết kiệm, gửi tiết kiệm, để dành, bỏ ống, mua vàng',
  khancap: 'quỹ khẩn cấp, khẩn cấp',
  chungkhoan: 'chứng khoán, cổ phiếu, chứng chỉ quỹ, trái phiếu, đầu tư',
  suaxe: 'sửa xe, thay nhớt, thay dầu, thay lốp, vá xe, vá săm, bảo dưỡng xe, ắc quy, đăng kiểm',
  giadung: 'sửa máy, máy giặt, tủ lạnh, điều hòa, máy lạnh, nồi, quạt, bếp, lò vi sóng, đồ gia dụng, bóng đèn, sửa ống nước, nội thất, bàn ghế, máy lọc nước',
  yte: 'cấp cứu, nhập viện, viện phí, bệnh viện, phẫu thuật, nhổ răng',
  khac: 'tiền phạt, nộp phạt, đánh rơi, mất tiền',
};
const INCOME = {
  luong: 'lương, nhận lương, lĩnh lương, tiền lương',
  thuong: 'thưởng, tiền thưởng, được thưởng',
  lamthem: 'làm thêm, làm ngoài, dạy thêm, freelance, tăng ca, ngoài giờ',
  lai: 'tiền lãi, lãi ngân hàng, lãi tiết kiệm, cổ tức',
  quatang: 'được cho, được tặng, được biếu, được lì xì',
  thukhac: 'nhận được, thu nhập, thu về, bán được, hoàn tiền, được hoàn, thu tiền, nhận tiền',
};
const list = (o) => Object.entries(o).flatMap(([cat, s]) => s.split(', ').map((text) => ({ cat, text, flat: plain(text) }))).sort((a, b) => b.flat.length - a.flat.length);
const INCOME_WORDS = list(INCOME);
/** Từ khóa của các danh mục đang dùng, cộng tên danh mục do người dùng tự đặt. */
let made = { cats: null, words: [] };
function spendWords() {
  if (made.cats !== CATS) {
    const on = Object.fromEntries(CATS.map((c) => [c.id, (KEYWORDS[c.id] ? KEYWORDS[c.id] + ', ' : '') + c.name.toLowerCase().replace(/\s*,\s*/g, ' ')]));
    made = { cats: CATS, words: list(on).filter((w) => w.flat.length > 1) };
  }
  return made.words;
}

// ---------- Số tiền ----------
const ONES = { không: 0, một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, nhăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
const WORDS = {
  ...Object.fromEntries(Object.entries(ONES).map(([k, v]) => [k, { one: v }])),
  mười: { ten: 1 }, mươi: { ten: 1 }, chục: { chuc: 1 }, trăm: { hundred: 1 }, linh: { and: 1 }, lẻ: { and: 1 }, rưỡi: { half: 1 }, rưởi: { half: 1 }, nửa: { semi: 1 },
  nghìn: { unit: 1e3 }, ngàn: { unit: 1e3 }, k: { unit: 1e3 }, ka: { unit: 1e3 }, cành: { unit: 1e3 },
  triệu: { unit: 1e6 }, tr: { unit: 1e6 }, củ: { unit: 1e6, slang: 1 }, tỷ: { unit: 1e9 }, tỉ: { unit: 1e9 },
  đồng: { dong: 1 }, đ: { dong: 1 }, vnd: { dong: 1 }, '₫': { dong: 1 },
};
const FLAT_WORDS = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [plain(k), v]));
// Số đứng trước các từ này là số lượng, không phải tiền
const COUNT = new Set('kg cân ký lạng gam lít cái chiếc quả trái con bộ đôi hộp gói chai lon thùng túi ly cốc bát tô đĩa suất phần vé người ngày tuần tháng năm giờ phút lần tầng km cây món tờ quyển cuốn lốc vỉ viên bên đứa g'.split(' ').flatMap((w) => [w, plain(w)]));
const NUM = /^\d/;

function digits(s) {
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''));
  return Number(s.replace(/[.,](?=.*[.,])/g, '').replace(',', '.'));
}

function tokenize(low, toned) {
  const out = [];
  for (const m of low.matchAll(/\d{1,3}(?: \d{3})+(?!\d)|\d[\d.,]*\d|\d|\p{L}+|₫|[,;.!?]/gu)) {
    const s = m[0];
    const t = { s, at: m.index, end: m.index + s.length };
    if (NUM.test(s)) t.n = digits(s.replace(/ /g, '.'));
    else Object.assign(t, (toned ? WORDS : FLAT_WORDS)[s]);
    out.push(t);
  }
  return out;
}

/** Số dưới 1000 kiểu nói: "hai trăm rưỡi", "tám chục", "hai lăm", "một trăm năm mươi lăm". */
function small(T, i) {
  const has = (t, k) => t && t[k] !== undefined;
  const tens = (j) => { // phần hàng chục trở xuống
    const a = T[j];
    if (has(a, 'ten')) return has(T[j + 1], 'one') ? { v: 10 + T[j + 1].one, j: j + 2, tens: true } : { v: 10, j: j + 1, tens: true };
    const u = has(a, 'one') ? a.one : has(a, 'n') && a.n < 10 && Number.isInteger(a.n) ? a.n : null;
    if (u === null) return null;
    if (has(T[j + 1], 'chuc')) return { v: u * 10, j: j + 2, tens: true, said: true };
    if (has(T[j + 1], 'ten')) return has(T[j + 2], 'one') ? { v: u * 10 + T[j + 2].one, j: j + 3, tens: true } : { v: u * 10, j: j + 2, tens: true };
    if (has(a, 'one') && has(T[j + 1], 'one') && (T[j + 2]?.unit || /^(lăm|nhăm|mốt|lam|nham|mot)$/.test(T[j + 1].s))) return { v: u * 10 + T[j + 1].one, j: j + 2, tens: true };
    return { v: u, j: j + 1 };
  };
  let j = i;
  let h = null;
  if (has(T[i], 'hundred') && (T[i + 1]?.half || has(T[i + 1], 'one'))) { h = 1; j = i + 1; } // "trăm rưỡi"
  else if (has(T[i], 'n') && !(T[i].n < 10 && (has(T[i + 1], 'chuc') || has(T[i + 1], 'ten'))) && !has(T[i + 1], 'hundred')) return { v: T[i].n, j: i + 1, digit: true };
  else {
    const a = tens(i);
    if (!a) return null;
    if (!has(T[a.j], 'hundred') || a.tens) return a;
    h = a.v;
    j = a.j + 1;
  }
  const r = { v: h * 100, j, said: true };
  if (T[j]?.half) return { ...r, v: r.v + 50, j: j + 1 };
  if (T[j]?.and) { const b = tens(j + 1); return b ? { ...r, v: r.v + b.v, j: b.j } : r; }
  const b = tens(j);
  if (!b || COUNT.has(T[b.j]?.s)) return r;
  return { ...r, v: r.v + (b.tens ? b.v : b.v * 10), j: b.j }; // "trăm hai" = 120
}

function amountAt(T, i) {
  let total = 0;
  let last = Infinity;
  let j = i;
  let strong = false;
  if (T[i]?.semi && T[i + 1]?.unit >= 1e6) return { v: T[i + 1].unit / 2, j: i + 2, strong: true };
  if (T[i]?.unit === 1e6 && !T[i].slang && (T[i + 1]?.half || T[i + 1]?.one !== undefined)) { total = 1e6; last = 1e6; j = i + 1; strong = true; } // "triệu rưỡi"
  for (;;) {
    if (last < Infinity && T[j]?.half) { total += last / 2; j++; break; }
    const a = small(T, j);
    if (!a) break;
    const u = T[a.j];
    const slangOk = !u?.slang || !T[a.j + 1] || T[a.j + 1].n !== undefined || T[a.j + 1].half || /[,;.]/.test(T[a.j + 1].s);
    if (u?.unit && u.unit < last && slangOk) {
      total += a.v * u.unit; last = u.unit; j = a.j + 1; strong = true;
      if (last === 1e3) break;
      continue;
    }
    if (COUNT.has(u?.s) && !(u.s === 'năm' && last < Infinity)) break;
    if (last === 1e6) { // "2 triệu 3", "1tr25", "1 triệu 250"
      total += a.v >= 100 || (a.tens && !a.digit) ? a.v * 1e3 : a.v * (a.v < 10 ? 1e5 : 1e4);
      j = a.j;
    } else if (last === 1e9) { total += a.v < 10 ? a.v * 1e8 : a.v * 1e6; j = a.j; } else if (last === Infinity) {
      if (a.said) return { v: a.v * 1e3, j: T[a.j]?.dong ? a.j + 1 : a.j, strong: true }; // "tám chục", "hai trăm"
      if (!a.digit) return null; // số bằng chữ mà không có đơn vị thì không chắc là tiền
      if (a.v >= 1e3) return { v: a.v, j: T[a.j]?.dong ? a.j + 1 : a.j, strong: true };
      const glued = T[a.j] && T[a.j].at === T[a.j - 1].end && /\p{L}/u.test(T[a.j].s) && !T[a.j].dong; // "4g"
      return glued || !a.v ? null : { v: a.v * 1e3, j: T[a.j]?.dong ? a.j + 1 : a.j, strong: false }; // "xăng 80"
    }
    break;
  }
  if (!total) return null;
  if (T[j]?.dong) j++;
  return { v: total, j, strong };
}

function findAmounts(T) {
  const out = [];
  for (let i = 0; i < T.length;) {
    const a = amountAt(T, i);
    if (a && a.v >= 100) { out.push({ v: Math.round(a.v), from: T[i].at, to: T[a.j - 1].end, strong: a.strong }); i = a.j; } else i++;
  }
  const strong = out.filter((a) => a.strong);
  return strong.length ? strong : out.slice(-1);
}

// ---------- Ngày ----------
const DAYS = [[/\b(hom nay|sang nay|trua nay|chieu nay|toi nay|vua nay|ban nay)\b/, 0], [/\b(hom qua|toi qua|dem qua|sang qua|trua qua|chieu qua|ngay hom qua)\b/, 1], [/\b(hom kia)\b/, 2]];
const WEEK = { 'chu nhat': 0, 'thu hai': 1, 'thu 2': 1, 'thu ba': 2, 'thu 3': 2, 'thu tu': 3, 'thu 4': 3, 'thu nam': 4, 'thu 5': 4, 'thu sau': 5, 'thu 6': 5, 'thu bay': 6, 'thu 7': 6 };

function findDate(flat, now) {
  const base = fromISO(now);
  const back = (n) => toISO(new Date(base.getFullYear(), base.getMonth(), base.getDate() - n));
  for (const [re, n] of DAYS) { const m = re.exec(flat); if (m) return { date: back(n), from: m.index, to: m.index + m[0].length }; }
  let m = /\b(chu nhat|thu (?:hai|ba|tu|nam|sau|bay|[2-7]))\b( tuan truoc| vua roi| tuan nay)?/.exec(flat);
  if (m) {
    let n = (base.getDay() - WEEK[m[1]] + 7) % 7;
    if (m[2] === ' tuan truoc') n = ((base.getDay() + 6) % 7) + 7 - ((WEEK[m[1]] + 6) % 7);
    return { date: back(n), from: m.index, to: m.index + m[0].length };
  }
  m = /\b(?:hom |ngay )*(?:ngay|mung|mong|hom) (?:mung |mong )?(\d{1,2})(?:(?: thang |\/)(\d{1,2}))?\b|\b(\d{1,2})\/(\d{1,2})\b/.exec(flat);
  if (m) {
    const d = Number(m[1] || m[3]);
    const mo = Number(m[2] || m[4] || 0);
    let at = new Date(base.getFullYear(), mo ? mo - 1 : base.getMonth(), d);
    if (at > base) at = mo ? new Date(base.getFullYear() - 1, mo - 1, d) : new Date(base.getFullYear(), base.getMonth() - 1, d);
    if (d >= 1 && d <= 31 && mo <= 12 && at.getDate() === d) return { date: toISO(at), from: m.index, to: m.index + m[0].length };
  }
  return null;
}

// ---------- Ghép lại ----------
const blank = (s, from, to) => s.slice(0, from) + ' '.repeat(to - from) + s.slice(to);
const re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Tìm cụm từ khóa dài nhất. Từ đơn phải khớp cả dấu, để "ca" không lẫn với "cá". */
function match(words, low, flat, toned) {
  for (const w of words) {
    const m = new RegExp(`(^|[^a-z0-9])${re(w.flat)}(?![a-z0-9])`).exec(flat);
    if (!m) continue;
    const from = m.index + m[1].length;
    if (toned && !w.text.includes(' ') && low.slice(from, from + w.text.length) !== w.text) {
      if (!new RegExp(`(^|[^\\p{L}\\d])${re(w.text)}(?![\\p{L}\\d])`, 'u').test(low)) continue;
    }
    return w;
  }
  return null;
}

/**
 * @param text câu nói hoặc câu gõ
 * @param ctx { me, names, txs, goals, now }
 * @returns danh sách { type, amount, cat, note, wallet, toWallet, who, purpose, date, goalId } ; cat = null nếu chưa đoán được
 */
export function parseSpoken(text, ctx) {
  const src = String(text || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!src) return [];
  const low = src.toLowerCase();
  if (low.length !== src.length) return [];
  const flat = [...low].map((c) => plain(c)[0] || c).join('');
  if (flat.length !== low.length) return [];
  const toned = low !== flat;
  const now = ctx.now || today();

  // Che các cụm ngày tháng trước, để "thứ hai", "ngày 15" không bị hiểu thành tiền
  const dates = [];
  let masked = low;
  let mflat = flat;
  for (let d; (d = findDate(mflat, now));) { dates.push(d); masked = blank(masked, d.from, d.to); mflat = blank(mflat, d.from, d.to); }

  const T = tokenize(masked, toned);
  const amounts = findAmounts(T);
  if (!amounts.length) return [];

  // Cắt câu thành từng khoản
  const cuts = [0];
  const descFirst = /[a-z]{2}/.test(mflat.slice(0, amounts[0].from).replace(/\b(toi|minh|anh|em|da|vua|moi|them|ghi|nhap|chi|het|mat)\b/g, ''));
  for (let i = 1; i < amounts.length; i++) {
    const from = amounts[i - 1].to;
    const gap = mflat.slice(from, amounts[i].from);
    const m = /[,;.!?]/.exec(gap) || /\b(va|roi|xong|sau do|voi lai)\b/.exec(gap);
    cuts.push(m ? from + m.index + m[0].length : descFirst ? from : amounts[i].from);
  }
  cuts.push(low.length);

  let carry = null;
  return amounts.map((a, i) => {
    const [from, to] = [cuts[i], cuts[i + 1]];
    const d = dates.find((x) => x.from >= from && x.from < to);
    if (d) carry = d.date;
    return one({ a, from, to, src, low, flat, masked, mflat, toned, date: carry, ctx });
  });
}

function one({ a, from, to, src, masked, mflat, toned, date, ctx }) {
  const { me, names, txs = [], goals = [] } = ctx;
  let raw = src.slice(from, to);
  let low = blank(masked, a.from, a.to).slice(from, to);
  let flat = blank(mflat, a.from, a.to).slice(from, to);
  const hide = (m) => { low = blank(low, m.index, m.index + m[0].length); flat = blank(flat, m.index, m.index + m[0].length); };
  const P = { chong: ['chong', plain(names.chong)], vo: ['vo', plain(names.vo)] };
  const alt = (w) => [...new Set(P[w])].map(re).join('|');
  const person = `(${alt('chong')}|${alt('vo')})`;
  const whoIs = (s) => (P.chong.includes(s) ? 'chong' : 'vo');

  const item = { type: 'chi', amount: a.v, cat: null, note: '', date };
  let m;

  const goal = goals.find((g) => /\b(gop|gui|de danh|bo|them|rut)\b/.test(flat) && flat.includes(plain(g.name)));
  // "góp 5 triệu vào quỹ chung" là để dành, "rút 1 triệu từ quỹ chung" là lấy tiền để dành ra
  const common = /\b(?:(?:bang|tu|lay|tra|dung|vao) )*(?:quy|vi|tien) chung\b/;
  const pot = !goal && common.test(flat) ? (/\brut\b/.test(flat) ? 'ruttk' : /\b(gop|nap|bo|gui|chuyen|dua)\b/.test(flat) ? 'guitk' : null) : null;

  // Đưa tiền cho nhau: "chuyển cho vợ 2 triệu", "vợ đưa chồng 500 nghìn"
  if (!goal && !pot && /\b(chuyen|dua)\b/.test(flat) && !/\bchuyen khoan\b/.test(flat)) {
    const source = new RegExp(`\\btu (?:vi )?(?:cua )?${person}\\b`).exec(flat);
    const from2 = source || new RegExp(`^\\W*${person}\\b`).exec(flat);
    const to2 = new RegExp(`\\b(?:chuyen|dua|cho|sang|qua|vao|den|ve) (?:tien )?(?:cho )?(?:vi )?(?:cua )?${person}\\b`).exec(flat);
    // "đưa vợ 2 triệu" là đưa tiền, "đưa vợ đi khám 300 nghìn" là một khoản chi
    const rest = [from2, to2].reduce((s, x) => (x ? s.replace(x[0], ' ') : s), flat).replace(/\b(chuyen|dua|tien|toi|minh|da|vua)\b/g, '');
    if ((source || to2) && (/\bchuyen\b/.test(flat) || !/[a-z]{2}/.test(rest))) {
      const fromW = from2 ? whoIs(from2[1]) : otherOf(whoIs(to2[1]));
      return { ...item, type: 'chuyen', cat: 'chuyen', wallet: fromW, toWallet: otherOf(fromW), who: fromW, purpose: 'chung' };
    }
  }

  // Ai chi, việc chung hay riêng
  let who = null;
  let purpose = null;
  if ((m = common.exec(flat))) { purpose = 'chung'; hide(m); }
  if ((m = new RegExp(`\\b(?:(?:bang|tu|lay|tra|dung|vao) )*(?:vi|tien)( rieng)?(?: cua)? ${person}\\b`).exec(flat))) { who = whoIs(m[2]); if (m[1]) purpose = 'rieng'; hide(m); }
  else if ((m = /\b(?:(?:bang|tu|lay|tra|dung|vao) )*(?:vi rieng|tien rieng)\b/.exec(flat))) { purpose = 'rieng'; hide(m); }
  else if ((m = /\b(?:(?:bang|tu|lay|tra|dung|vao) )*(?:tien tui|vi (?:cua )?(?:toi|minh))\b/.exec(flat))) { who = me; hide(m); }
  if ((m = /\b(?:(?:cho|la) )?(?:viec|chi|muc dich|tieu|khoan) (rieng|chung)\b/.exec(flat))) { purpose = m[1]; hide(m); }

  if ((m = new RegExp(`^\\W*${person}\\b`).exec(flat)) || (m = new RegExp(`\\b(?:do )?${person}(?= (?:chi|tra|mua|dong|nhan|linh)\\b)`).exec(flat))) { who = whoIs(m[1]); hide(m); }

  // Thu hay chi, và danh mục
  const spends = /\b(chi|mua|tra|dong|nop|bieu|mung)\b/.test(flat);
  const inc = match(INCOME_WORDS, low, flat, toned);
  if (inc && !(spends && !/\b(nhan|duoc|linh)\b/.test(flat))) { item.type = 'thu'; item.cat = inc.cat; }

  // Ghi chú: phần còn lại sau khi bỏ số tiền, ngày, ví, từ đệm
  const junk = /\b(toi|minh|da|vua|moi|them|ghi|nhap|het|mat|ton|khoang|tam|la|nhe|nha|a|oi|voi gia|gia|so tien|chi tieu|khoan chi|khoan thu|chi)\b/g;
  const keepNha = toned ? /nhà/ : /\b(tien|thue|sua) nha\b/;
  for (const j of [...flat.matchAll(junk)]) {
    if (j[0] === 'nha' && keepNha.test(low)) continue;
    if (toned && !['tôi', 'mình', 'đã', 'vừa', 'mới', 'thêm', 'ghi', 'nhập', 'hết', 'mất', 'tốn', 'khoảng', 'tầm', 'là', 'nhé', 'nha', 'ạ', 'ơi', 'với giá', 'giá', 'số tiền', 'chi tiêu', 'khoản chi', 'khoản thu', 'chi'].includes(low.slice(j.index, j.index + j[0].length))) continue;
    if (/^(mat|gia|tam)$/.test(j[0]) && !toned) continue;
    hide(j);
  }
  raw = [...raw].map((c, k) => (/\s/.test(low[k] ?? ' ') ? ' ' : c)).join('');
  let note = raw.replace(/\s+/g, ' ').replace(/^[\s,;.!?:-]+|[\s,;.!?:-]+$/g, '').replace(/^(và|rồi|xong|sau đó|cho|của|bằng|va|roi)\s+/i, '').replace(/\s+(và|rồi|xong|bằng|từ|cho|của|va|roi)$/i, '').trim();
  if (/^(và|rồi|xong|cho|của|bằng|từ)$/i.test(note)) note = '';
  note = note.slice(0, 120);
  item.note = note && note[0].toUpperCase() + note.slice(1);

  // Học từ sổ: ghi chú giống hệt lần trước thì dùng lại danh mục và ví lần trước
  const key = plain(item.note);
  const past = key && item.type === 'chi' ? [...txs].sort(newestFirst).filter((t) => t.type === 'chi' && !t.goalId && plain(t.note) === key) : [];
  if (goal) {
    if (/\brut\b/.test(flat)) { item.type = 'thu'; item.cat = 'ruttk'; item.note = `Rút: ${goal.name}`; } else { item.type = 'chi'; item.cat = goal.icon === 'khancap' ? 'khancap' : 'guitk'; item.note = `Góp: ${goal.name}`; }
    item.goalId = goal.id;
  } else if (pot) { item.type = pot === 'ruttk' ? 'thu' : 'chi'; item.cat = pot; item.note = pot === 'ruttk' ? 'Rút tiết kiệm' : 'Góp tiết kiệm'; }
  else if (item.type === 'chi') item.cat = past.find((t) => CATS.some((c) => c.id === t.cat))?.cat || match(spendWords(), low, flat, toned)?.cat || null;

  item.who = item.wallet = who || me;
  item.purpose = purpose || (item.type === 'thu' ? 'chung' : past.find((t) => t.who === item.who)?.purpose || usualPurpose(txs, item.who, item.cat));
  return item;
}
