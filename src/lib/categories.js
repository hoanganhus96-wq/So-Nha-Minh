import {
  House, Zap, Wifi, HeartHandshake, ShoppingBasket, ShoppingCart, Soup, Fuel, Baby, GraduationCap,
  HeartPulse, ShieldCheck, Coffee, Utensils, Gift, Plane, Shirt, PiggyBank, LifeBuoy, ChartLine,
  Wrench, WashingMachine, Stethoscope, CircleEllipsis, Banknote, Award, Briefcase, Percent, Undo2, ArrowLeftRight, Tag,
} from 'lucide-react';

/** Các mục ngân sách ban đầu. Người dùng đổi tên, thêm, bớt trong app (xem applyContent). */
const BASE_GROUPS = [
  { id: 'thietyeu', name: 'Thiết yếu cố định', icon: House },
  { id: 'sinhhoat', name: 'Sinh hoạt hàng ngày', icon: ShoppingBasket },
  { id: 'concai', name: 'Con cái, tương lai, sức khỏe', icon: Baby },
  { id: 'huongthu', name: 'Hưởng thụ & giao lưu', icon: Coffee },
  { id: 'tietkiem', name: 'Tiết kiệm & đầu tư', icon: PiggyBank },
  { id: 'phatsinh', name: 'Phát sinh đột xuất', icon: Wrench },
];

/** Nhóm này là tiền để dành, không tính vào "Tổng chi". */
export const SAVING = 'tietkiem';

const BASE_CATS = [
  { id: 'nha', name: 'Nhà ở', group: 'thietyeu', icon: House },
  { id: 'diennuoc', name: 'Điện, nước', group: 'thietyeu', icon: Zap },
  { id: 'internet', name: 'Internet, ĐT', group: 'thietyeu', icon: Wifi },
  { id: 'bome', name: 'Gửi bố mẹ', group: 'thietyeu', icon: HeartHandshake },
  { id: 'dicho', name: 'Đi chợ', group: 'sinhhoat', icon: ShoppingBasket },
  { id: 'sieuthi', name: 'Siêu thị', group: 'sinhhoat', icon: ShoppingCart },
  { id: 'anuong', name: 'Ăn uống', group: 'sinhhoat', icon: Soup },
  { id: 'xang', name: 'Xăng xe', group: 'sinhhoat', icon: Fuel },
  { id: 'con', name: 'Đồ cho con', group: 'concai', icon: Baby },
  { id: 'hoc', name: 'Học phí', group: 'concai', icon: GraduationCap },
  { id: 'suckhoe', name: 'Sức khỏe', group: 'concai', icon: HeartPulse },
  { id: 'baohiem', name: 'Bảo hiểm', group: 'concai', icon: ShieldCheck },
  { id: 'caphe', name: 'Cà phê', group: 'huongthu', icon: Coffee },
  { id: 'anngoai', name: 'Ăn ngoài', group: 'huongthu', icon: Utensils },
  { id: 'hieuhi', name: 'Hiếu hỉ', group: 'huongthu', icon: Gift },
  { id: 'dulich', name: 'Du lịch', group: 'huongthu', icon: Plane },
  { id: 'muasam', name: 'Mua sắm', group: 'huongthu', icon: Shirt },
  { id: 'guitk', name: 'Gửi tiết kiệm', group: 'tietkiem', icon: PiggyBank },
  { id: 'khancap', name: 'Quỹ khẩn cấp', group: 'tietkiem', icon: LifeBuoy },
  { id: 'chungkhoan', name: 'Chứng khoán', group: 'tietkiem', icon: ChartLine },
  { id: 'suaxe', name: 'Sửa xe', group: 'phatsinh', icon: Wrench },
  { id: 'giadung', name: 'Đồ gia dụng', group: 'phatsinh', icon: WashingMachine },
  { id: 'yte', name: 'Y tế đột xuất', group: 'phatsinh', icon: Stethoscope },
  { id: 'khac', name: 'Khoản khác', group: 'phatsinh', icon: CircleEllipsis },
];

export const WITHDRAW = 'ruttk';
export const INCOME_CATS = [
  { id: 'luong', name: 'Lương', icon: Banknote },
  { id: 'thuong', name: 'Thưởng', icon: Award },
  { id: 'lamthem', name: 'Làm thêm', icon: Briefcase },
  { id: 'lai', name: 'Lãi, đầu tư', icon: Percent },
  { id: 'quatang', name: 'Được cho', icon: Gift },
  { id: 'thukhac', name: 'Thu khác', icon: CircleEllipsis },
];

const TRANSFER = { id: 'chuyen', name: 'Đưa tiền cho nhau', icon: ArrowLeftRight };
const WITHDRAW_CAT = { id: WITHDRAW, name: 'Rút tiết kiệm', icon: Undo2 };

/** Hai danh mục này gắn với Mục tiêu tiết kiệm, "Khoản khác" là chỗ dự phòng: đổi tên được, không ẩn hay chuyển mục. */
export const FIXED = ['guitk', 'khancap', 'khac'];

export let GROUPS;
export let CATS; // danh mục đang dùng
export let ALL_CATS; // gồm cả danh mục đã ẩn, để giao dịch cũ vẫn hiện đúng tên
let byId;

/**
 * Áp dụng tên mục và danh mục do người dùng đặt.
 * content = { groups: [{ id, name }], cats: [{ id, name, group, hidden }] } ; null = theo mặc định.
 */
export function applyContent(content) {
  const text = (x, d) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 40) : d);
  const list = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y.id === 'string') : []);
  const custom = list(content?.groups);
  GROUPS = custom.length ? custom.map((g) => {
    const base = BASE_GROUPS.find((b) => b.id === g.id);
    return { id: g.id, name: text(g.name, base?.name || 'Mục khác'), icon: base?.icon || Tag };
  }) : BASE_GROUPS;
  for (const id of [SAVING]) if (!GROUPS.some((g) => g.id === id)) GROUPS = [...GROUPS, BASE_GROUPS.find((b) => b.id === id)];
  if (!GROUPS.some((g) => g.id !== SAVING)) GROUPS = [BASE_GROUPS.at(-1), ...GROUPS];
  const spare = GROUPS.findLast((g) => g.id !== SAVING);
  const mine = list(content?.cats);
  ALL_CATS = [...mine, ...BASE_CATS.filter((b) => !mine.some((c) => c.id === b.id))].map((c) => {
    const base = BASE_CATS.find((b) => b.id === c.id);
    const group = (base && FIXED.includes(c.id) && c.id !== 'khac' ? GROUPS.find((g) => g.id === SAVING) : GROUPS.find((g) => g.id === c.group)) || spare;
    return { id: c.id, name: text(c.name, base?.name || 'Danh mục'), group: group.id, icon: base?.icon || Tag, hidden: !!c.hidden && !FIXED.includes(c.id) };
  });
  CATS = ALL_CATS.filter((c) => !c.hidden);
  byId = new Map([...ALL_CATS, ...INCOME_CATS, TRANSFER, WITHDRAW_CAT].map((c) => [c.id, c]));
}
applyContent(null);

export const catOf = (t) => (t.type === 'chuyen' ? TRANSFER : byId.get(t.cat) || byId.get(t.type === 'thu' ? 'thukhac' : 'khac'));
export const groupOf = (t) => (t.type === 'chi' ? catOf(t).group : null);
export const groupName = (id) => GROUPS.find((g) => g.id === id)?.name || '';

export const TYPES = { chi: 'Chi', thu: 'Thu', chuyen: 'Đưa tiền' };
export const PEOPLE = ['chong', 'vo'];

export const DEFAULT_SETTINGS = {
  names: { chong: 'Chồng', vo: 'Vợ' },
  opening: { chong: 0, vo: 0 },
  budgets: { thietyeu: 0, sinhhoat: 0, concai: 0, huongthu: 0, tietkiem: 0, phatsinh: 0 },
  content: null,
  fixed: [],
  sample: false,
};
export const walletName = (w, names) => `Ví ${names[w]}`;
