import test from 'node:test';
import assert from 'node:assert/strict';
import { applyContent } from '../src/lib/categories.js';
import { parseSpoken } from '../src/lib/voice.js';

const ctx = {
  me: 'chong', names: { chong: 'Chồng', vo: 'Vợ' }, now: '2026-12-22', // thứ ba
  goals: [{ id: 'g1', name: 'Quỹ khẩn cấp', icon: 'khancap' }, { id: 'g2', name: 'Du lịch Đà Nẵng', icon: 'dulich' }],
  txs: [{ id: '1', type: 'chi', cat: 'huongthu', amount: 1, note: 'x', who: 'chong', wallet: 'chong', date: '2026-12-01' },
    { id: '2', type: 'chi', cat: 'giadung', amount: 90000, note: 'Bác Tư', who: 'chong', wallet: 'chong', purpose: 'rieng', date: '2026-12-02' }],
};
const p = (s, c = {}) => parseSpoken(s, { ...ctx, ...c });

test('đọc đúng số tiền', () => {
  const cases = {
    'đi chợ 150 nghìn': 150e3, 'đi chợ 150.000': 150e3, 'đi chợ 150.000đ': 150e3, 'đi chợ 150.000 đồng': 150e3, 'đi chợ 150,000 ₫': 150e3, 'đi chợ 150 000 đồng': 150e3, 'đi chợ 150k': 150e3,
    'đi chợ một trăm năm mươi nghìn': 150e3, 'đi chợ trăm rưỡi': 150e3, 'đi chợ một trăm rưỡi': 150e3, 'đi chợ hai trăm': 200e3, 'đi chợ hai trăm rưỡi': 250e3, 'đi chợ một trăm hai': 120e3,
    'đổ xăng tám chục': 80e3, 'đổ xăng 80': 80e3, 'đổ xăng 8 chục': 80e3, 'cà phê ba mươi lăm nghìn': 35e3, 'cà phê hai lăm nghìn': 25e3, 'cà phê mười lăm ngàn': 15e3, 'cà phê bốn tám nghìn': 48e3,
    'tiền nhà bảy triệu rưỡi': 7.5e6, 'tiền nhà 7 triệu rưỡi': 7.5e6, 'tiền nhà 7,5 triệu': 7.5e6, 'tiền nhà 7.5 triệu': 7.5e6, 'tiền nhà 7tr5': 7.5e6, 'tiền nhà bảy triệu năm trăm nghìn': 7.5e6, 'tiền nhà 7.500.000': 7.5e6,
    'tiền điện 1 triệu 2': 1.2e6, 'tiền điện một triệu hai': 1.2e6, 'tiền điện triệu hai': 1.2e6, 'tiền điện 1 triệu 250': 1.25e6, 'tiền điện 1tr25': 1.25e6, 'tiền điện 1 triệu 2 trăm': 1.2e6, 'tiền điện hai triệu ba trăm năm mươi nghìn': 2.35e6,
    'học phí nửa triệu': 5e5, 'mua xe 1 tỷ 2': 1.2e9, 'biếu ông bà 2 củ': 2e6, 'di cho 150 nghin': 150e3, 'bieu ong ba 3 trieu': 3e6, 'do xang tam chuc': 80e3, 'một trăm linh năm nghìn tiền rau': 105e3,
    'mua 3 cái áo 450 nghìn': 450e3, '2 bát phở 90 nghìn': 90e3, 'mua 2 củ hành 10 nghìn': 10e3, 'nạp 4g 90 nghìn': 90e3, 'mua điện thoại iphone 15 20 triệu': 20e6,
  };
  for (const [s, v] of Object.entries(cases)) assert.deepEqual(p(s).map((x) => x.amount), [v], s);
});

test('đoán đúng danh mục', () => {
  const cases = {
    'đi chợ 150k': 'dicho', 'mua rau với thịt 90k': 'dicho', 'đổ xăng 80k': 'xang', 'tiền điện tháng này 1 triệu': 'diennuoc', 'ăn phở 45k': 'anuong', 'cả nhà ăn lẩu 500k': 'anngoai', 'mừng cưới bạn 500k': 'hieuhi',
    'mua sữa cho con 480k': 'con', 'học phí mầm non 2 triệu 8': 'hoc', 'mua thuốc cảm 70k': 'suckhoe', 'thay lốp xe 350k': 'suaxe', 'sửa máy giặt 600k': 'giadung', 'nạp thẻ điện thoại 100k': 'internet', 'mua điện thoại 8 triệu': 'muasam',
    'biếu bố mẹ 3 triệu': 'bome', 'gửi tiết kiệm 5 triệu': 'guitk', 'mua cổ phiếu 2 triệu': 'chungkhoan', 'trà sữa 55k': 'caphe', 'vé máy bay 3 triệu': 'dulich', 'cá thu 120k': 'dicho', 'tiền nhà 7 triệu': 'nha', 'bảo hiểm 1 triệu': 'baohiem',
    'ca phe 35k': 'caphe', 'di sieu thi 400k': 'sieuthi', 'xyz 20k': null,
  };
  for (const [s, c] of Object.entries(cases)) assert.equal(p(s)[0].cat, c, s);
});

test('thu nhập, chuyển ví, mục tiêu', () => {
  const [l] = p('nhận lương 18 triệu rưỡi');
  assert.deepEqual([l.type, l.cat, l.amount, l.wallet, l.who], ['thu', 'luong', 18.5e6, 'chong', 'chong']);
  const [v] = p('vợ nhận thưởng 5 triệu');
  assert.deepEqual([v.type, v.cat, v.wallet, v.who], ['thu', 'thuong', 'vo', 'vo']);
  const t = (s) => { const [x] = p(s); return [x.type, x.wallet, x.toWallet, x.amount]; };
  const s = (x) => { const [y] = p(x); return [y.type, y.cat, y.who, y.amount]; };
  assert.deepEqual(s('góp 15 triệu vào quỹ chung'), ['chi', 'guitk', 'chong', 15e6]);
  assert.deepEqual(s('vợ góp quỹ chung 11 triệu'), ['chi', 'guitk', 'vo', 11e6]);
  assert.deepEqual(s('rút 1 triệu từ quỹ chung'), ['thu', 'ruttk', 'chong', 1e6]);
  assert.deepEqual(s('đi chợ 150 nghìn quỹ chung'), ['chi', 'dicho', 'chong', 150e3]);
  assert.deepEqual(s('vợ chuyển tiền nhà 7 triệu'), ['chi', 'nha', 'vo', 7e6]);
  assert.deepEqual(s('đưa vợ đi khám 300 nghìn'), ['chi', 'suckhoe', 'chong', 300e3]);
  assert.deepEqual(t('đưa vợ 2 triệu'), ['chuyen', 'chong', 'vo', 2e6]);
  assert.deepEqual(t('vợ đưa chồng 500 nghìn'), ['chuyen', 'vo', 'chong', 5e5]);
  assert.deepEqual(t('chuyển cho vợ 2 triệu'), ['chuyen', 'chong', 'vo', 2e6]);
  assert.deepEqual(t('chuyển từ ví vợ sang ví chồng 3 triệu'), ['chuyen', 'vo', 'chong', 3e6]);
  assert.equal(p('chuyển khoản tiền điện 900 nghìn')[0].cat, 'diennuoc');
  const [g] = p('góp 3 triệu vào quỹ khẩn cấp');
  assert.deepEqual([g.type, g.cat, g.goalId, g.wallet], ['chi', 'khancap', 'g1', 'chong']);
  assert.equal(p('trả lương giúp việc 4 triệu')[0].type, 'chi');
});

test('ngày, ví, người, ghi chú', () => {
  const [a] = p('Hôm qua đổ xăng 80 nghìn ví riêng');
  assert.deepEqual([a.date, a.wallet, a.purpose, a.note, a.amount], ['2026-12-21', 'chong', 'rieng', 'Đổ xăng', 80e3]);
  const [b] = p('vợ đi siêu thị hết 420 nghìn');
  assert.deepEqual([b.who, b.wallet, b.note, b.cat, b.date], ['vo', 'vo', 'Đi siêu thị', 'sieuthi', null]);
  const day = (s) => p(s)[0].date;
  assert.equal(day('thứ hai ăn phở 50 nghìn'), '2026-12-21');
  assert.equal(day('chủ nhật ăn lẩu 500 nghìn'), '2026-12-20');
  assert.equal(day('thứ 7 tuần trước ăn lẩu 500 nghìn'), '2026-12-19');
  assert.equal(day('ngày 15 đóng học phí 2 triệu'), '2026-12-15');
  assert.equal(day('ngày 28 đóng học phí 2 triệu'), '2026-11-28');
  assert.equal(day('ngày 5 tháng 11 tiền nhà 7 triệu'), '2026-11-05');
  assert.equal(p('ngày 15 đóng học phí 2 triệu')[0].amount, 2e6);
  assert.equal(p('cà phê 40 nghìn việc chung tiền túi')[0].purpose, 'chung');
  assert.equal(p('Mua quà cho vợ 500 nghìn')[0].who, 'chong');
  assert.equal(p('Mai đi chợ 200 nghìn', { names: { chong: 'Nam', vo: 'Mai' } })[0].who, 'vo');
});

test('nhiều khoản trong một câu', () => {
  const s = (t) => p(t).map((x) => [x.note, x.amount, x.cat]);
  const two = [['Đi chợ', 150e3, 'dicho'], ['Đổ xăng', 80e3, 'xang']];
  assert.deepEqual(s('đi chợ 150 nghìn, đổ xăng 80 nghìn'), two);
  assert.deepEqual(s('đi chợ 150 nghìn đổ xăng 80 nghìn'), two);
  assert.deepEqual(s('đi chợ 150 nghìn và đổ xăng tám chục'), two);
  assert.deepEqual(s('Đi chợ 150.000 đổ xăng 80.000 cà phê 35.000').map((x) => x[1]), [150e3, 80e3, 35e3]);
  assert.deepEqual(s('150 nghìn đi chợ 80 nghìn đổ xăng'), two);
  assert.deepEqual(p('hôm qua đi chợ 150 nghìn, đổ xăng 80 nghìn').map((x) => x.date), ['2026-12-21', '2026-12-21']);
});

test('học từ sổ và câu không có tiền', () => {
  const [x] = p('bác Tư 90 nghìn');
  assert.deepEqual([x.cat, x.wallet, x.purpose], ['giadung', 'chong', 'rieng']);
  assert.deepEqual(p('hôm nay trời đẹp'), []);
  assert.deepEqual(p(''), []);
});

test('danh mục tự đặt tên', () => {
  applyContent({ groups: [{ id: 'g1', name: 'Tiền cố định' }, { id: 'tietkiem', name: 'Để dành' }], cats: [{ id: 'c1', name: 'Nuôi mèo', group: 'g1' }, { id: 'caphe', name: 'Cà phê', group: 'g1', hidden: true }] });
  assert.equal(p('nuôi mèo 200 nghìn')[0].cat, 'c1');
  assert.equal(p('cà phê 35 nghìn')[0].cat, null);
  applyContent(null);
});
