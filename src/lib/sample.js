// Dữ liệu mẫu: gia đình trẻ, hai vợ chồng đi làm, một con học mầm non. Ngày tháng tính lùi từ hôm nay.
import { today, monthOf, shiftMonth, daysInMonth } from './format.js';

// Bộ sinh số giả ngẫu nhiên cố định, để dữ liệu mẫu lần nào mở cũng giống nhau.
function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function sampleData() {
  const now = today();
  const cur = monthOf(now);
  const r = rng(2026);
  const tx = {};
  let n = 0;
  const between = (a, b, step) => Math.round((a + r() * (b - a)) / step) * step;

  const add = (ym, day, type, amount, rest) => {
    const date = `${ym}-${String(Math.min(day, daysInMonth(ym))).padStart(2, '0')}`;
    if (date > now) return;
    const id = 'mau' + String(++n).padStart(4, '0');
    tx[id] = { id, type, amount, date, note: '', purpose: 'chung', createdAt: n, ...rest };
  };
  const chi = (ym, day, cat, amount, note, who, purpose = 'chung', extra) =>
    add(ym, day, 'chi', amount, { cat, note, who, wallet: who, purpose, ...extra });

  for (let back = 5; back >= 0; back--) {
    const ym = shiftMonth(cur, -back);
    const k = 5 - back;
    add(ym, 5, 'thu', 18_500_000, { cat: 'luong', note: 'Lương tháng', who: 'chong', wallet: 'chong', purpose: 'chung' });
    add(ym, 5, 'thu', 13_000_000, { cat: 'luong', note: 'Lương tháng', who: 'vo', wallet: 'vo', purpose: 'chung' });
    if (k % 2) add(ym, 14, 'thu', between(1_800_000, 2_800_000, 100_000), { cat: 'lamthem', note: 'Dịch tài liệu buổi tối', who: 'vo', wallet: 'vo', purpose: 'rieng' });
    if (k === 2) add(ym, 20, 'thu', 5_000_000, { cat: 'thuong', note: 'Thưởng quý', who: 'chong', wallet: 'chong', purpose: 'chung' });

    chi(ym, 6, 'nha', 7_500_000, 'Tiền thuê nhà', 'chong');
    chi(ym, 8, 'diennuoc', between(780_000, 1_250_000, 10_000), 'Điện và nước', 'vo');
    chi(ym, 8, 'internet', 265_000, 'Cáp quang', 'chong');
    chi(ym, 7, 'bome', 3_000_000, 'Biếu ông bà hai bên', 'vo');
    chi(ym, 5, 'hoc', 2_850_000, 'Học phí mầm non', 'vo');
    chi(ym, 9, 'con', between(450_000, 620_000, 10_000), 'Sữa và bỉm', 'vo');
    chi(ym, 19, 'con', between(180_000, 380_000, 10_000), 'Quần áo cho bé', 'vo');

    for (let d = 1 + (k % 2); d <= 31; d += 2) chi(ym, d, 'dicho', between(120_000, 260_000, 5_000), 'Đi chợ', r() > 0.25 ? 'vo' : 'chong');
    for (const d of [3, 11, 18, 26]) chi(ym, d, 'sieuthi', between(280_000, 560_000, 1_000), 'Siêu thị cuối tuần', r() > 0.5 ? 'vo' : 'chong');
    for (const d of [4, 12, 21, 28]) chi(ym, d, 'xang', between(70_000, 100_000, 10_000), 'Đổ xăng', 'chong');
    for (const d of [10, 24]) chi(ym, d, 'xang', 60_000, 'Đổ xăng', 'vo');
    for (const d of [2, 7, 13, 16, 20, 27]) chi(ym, d, 'caphe', between(35_000, 65_000, 5_000), 'Cà phê sáng', 'chong', 'rieng');
    for (const d of [9, 22]) chi(ym, d, 'caphe', between(45_000, 75_000, 5_000), 'Trà với bạn', 'vo', 'rieng');
    chi(ym, 15, 'anngoai', between(320_000, 520_000, 10_000), 'Cả nhà ăn lẩu', 'chong');
    chi(ym, 22, 'anngoai', between(180_000, 320_000, 10_000), 'Phở và bún chả', 'vo');
    chi(ym, 17, 'muasam', between(250_000, 600_000, 10_000), 'Mỹ phẩm', 'vo', 'rieng');
    if (k !== 3) chi(ym, 13, 'hieuhi', 500_000 * (1 + (k % 2)), 'Mừng cưới đồng nghiệp', k % 2 ? 'chong' : 'vo');

    chi(ym, 7, 'khancap', 3_000_000, 'Góp quỹ khẩn cấp', 'chong', 'chung', { goalId: 'maukhancap' });
    chi(ym, 7, 'guitk', 2_000_000, 'Để dành đi Đà Nẵng', 'vo', 'chung', { goalId: 'maudulich' });
    chi(ym, 10, 'chungkhoan', 1_500_000, 'Chứng chỉ quỹ', 'chong');
  }
  chi(cur, 11, 'suaxe', 850_000, 'Thay lốp và nhớt xe máy', 'chong');
  chi(cur, 16, 'suckhoe', 420_000, 'Khám họng cho bé', 'vo');
  chi(shiftMonth(cur, -1), 12, 'giadung', 1_350_000, 'Sửa máy giặt', 'chong');
  chi(shiftMonth(cur, -3), 18, 'yte', 960_000, 'Nhổ răng khôn', 'vo');

  const goals = {
    maukhancap: { id: 'maukhancap', name: 'Quỹ khẩn cấp', icon: 'khancap', target: 90_000_000, initial: 33_000_000, deadline: shiftMonth(cur, 12), createdAt: 1 },
    maudulich: { id: 'maudulich', name: 'Du lịch Đà Nẵng', icon: 'dulich', target: 18_000_000, initial: 2_500_000, deadline: shiftMonth(cur, 6), createdAt: 2 },
    mausuanha: { id: 'mausuanha', name: 'Mua xe, sửa nhà', icon: 'nha', target: 150_000_000, initial: 21_000_000, deadline: shiftMonth(cur, 30), createdAt: 3 },
  };
  const settings = {
    names: { chong: 'Chồng', vo: 'Vợ' },
    opening: { chong: 9_200_000, vo: 12_800_000 },
    budgets: { thietyeu: 12_500_000, sinhhoat: 5_500_000, concai: 5_500_000, huongthu: 3_000_000, tietkiem: 6_500_000, phatsinh: 1_500_000 },
    fixed: [
      { id: 'maudt', name: 'Cước điện thoại', cat: 'internet', amount: 200_000, day: Number(now.slice(8)), who: 'chong', purpose: 'chung', since: cur },
      { id: 'maunha', name: 'Tiền thuê nhà', cat: 'nha', amount: 7_500_000, day: 6, who: 'chong', purpose: 'chung', since: shiftMonth(cur, 1) },
    ],
    sample: true,
  };
  return { tx, goals, settings };
}
