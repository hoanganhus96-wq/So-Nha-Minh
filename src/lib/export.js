// Xuất CSV, Excel (.xlsx), JSON và bản tóm tắt để dán vào AI.
import { GROUPS, SAVING, TYPES, catOf, groupOf, groupName, walletName } from './categories.js';
import { byPerson, goalProgress, monthSummary, newestFirst, balances } from './finance.js';
import { dmy, money, monthLabel, shiftMonth, today } from './format.js';

const HEAD = ['Ngày', 'Loại', 'Số tiền (VNĐ)', 'Nhóm', 'Danh mục', 'Nguồn tiền', 'Chuyển đến', 'Ai chi/thu', 'Mục đích', 'Ghi chú'];

export function txRows(txs, names) {
  return [...txs].sort(newestFirst).map((t) => [
    dmy(t.date), TYPES[t.type], t.amount, groupName(groupOf(t)), catOf(t).name, walletName(t.wallet, names),
    t.type === 'chuyen' ? walletName(t.toWallet, names) : '', names[t.who],
    t.type === 'chuyen' ? '' : t.purpose === 'rieng' ? 'Riêng' : 'Chung', t.note || '',
  ]);
}

/** CSV UTF-8 có BOM để Excel đọc đúng dấu tiếng Việt. */
export function toCSV(txs, names) {
  const cell = (v) => {
    if (typeof v === 'number') return String(v);
    const s = /^[=+\-@\t\r]/.test(v) ? "'" + v : v; // chặn ô bị Excel hiểu nhầm thành công thức
    return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '\ufeff' + [HEAD, ...txRows(txs, names)].map((r) => r.map(cell).join(',')).join('\r\n');
}

// ---- Excel .xlsx tối giản: vài file XML đóng gói zip, không cần thư viện ngoài ----
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const colName = (i) => String.fromCharCode(65 + i);

function sheetXML(rows, widths, moneyCols) {
  const body = rows.map((row, y) => {
    const cells = row.map((v, x) => {
      const ref = colName(x) + (y + 1);
      const style = y === 0 ? 1 : moneyCols.includes(x) ? 2 : 0;
      return typeof v === 'number'
        ? `<c r="${ref}" s="${style}"><v>${v}</v></c>`
        : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    });
    return `<row r="${y + 1}">${cells.join('')}</row>`;
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body.join('')}</sheetData></worksheet>`;
}

export function toXLSX(txs, names) {
  const months = [...new Set(txs.map((t) => t.date.slice(0, 7)))].sort().reverse();
  const summary = [
    ['Tháng', 'Tổng thu', 'Tổng chi', 'Gửi tiết kiệm, đầu tư', 'Tỷ lệ tiết kiệm (%)', ...GROUPS.filter((g) => g.id !== SAVING).map((g) => g.name)],
    ...months.map((ym) => {
      const m = monthSummary(txs, ym);
      return [monthLabel(ym), m.income, m.spend, m.saved, m.rate === null ? '' : Math.round(m.rate * 1000) / 10, ...GROUPS.filter((g) => g.id !== SAVING).map((g) => m.groups[g.id])];
    }),
  ];
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zip({
    '[Content_Types].xml': xml + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels': xml + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': xml + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets><sheet name="Giao dịch" sheetId="1" r:id="rId1"/><sheet name="Tổng kết tháng" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': xml + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': xml + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml': sheetXML([HEAD, ...txRows(txs, names)], [12, 11, 16, 28, 18, 14, 14, 12, 11, 34], [2]),
    'xl/worksheets/sheet2.xml': sheetXML(summary, [16, 15, 15, 22, 20, 20, 20, 28, 22, 20], [1, 2, 3, 5, 6, 7, 8, 9]),
  });
}

function crc32(bytes) {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function zip(files) {
  const enc = new TextEncoder();
  const out = [];
  const dir = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name);
    const data = enc.encode(text);
    const crc = crc32(data);
    const fields = (v) => { // phần chung giữa đầu mục và mục lục
      v.setUint16(2, 0x0800, true); // tên file là UTF-8
      v.setUint16(8, 0x21, true); // 01/01/1980
      v.setUint32(10, crc, true);
      v.setUint32(14, data.length, true);
      v.setUint32(18, data.length, true);
      v.setUint16(22, n.length, true);
    };
    const local = new Uint8Array(30);
    let v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    fields(new DataView(local.buffer, 4));
    const central = new Uint8Array(46);
    v = new DataView(central.buffer);
    v.setUint32(0, 0x02014b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 20, true);
    fields(new DataView(central.buffer, 6));
    v.setUint32(42, at, true);
    out.push(local, n, data);
    dir.push(central, n);
    at += 30 + n.length + data.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array(22);
  const v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, dir.length / 2, true);
  v.setUint16(10, dir.length / 2, true);
  v.setUint32(12, size, true);
  v.setUint32(16, at, true);
  const all = [...out, ...dir, end];
  const buf = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const b of all) { buf.set(b, p); p += b.length; }
  return buf;
}

// ---- JSON sao lưu ----
export const toJSON = (state) => JSON.stringify({ app: 'so-nha-minh', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 1);

export function readBackup(text) {
  const raw = JSON.parse(text);
  const list = (x) => (Array.isArray(x) ? x : Object.values(x || {}));
  const okWallet = (w) => ['chung', // sổ tạo từ bản cũ, quy đổi trong legacy.js
     'chong', 'vo'].includes(w);
  const okId = (id) => typeof id === 'string' && /^[\w-]{1,80}$/.test(id);
  const txs = list(raw.tx).filter((t) =>
    t && okId(t.id) && TYPES[t.type] && Number.isFinite(t.amount) && t.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
    okWallet(t.wallet) && (t.type !== 'chuyen' || okWallet(t.toWallet)) && ['chong', 'vo'].includes(t.who));
  const goals = list(raw.goals).filter((g) => g && okId(g.id) && g.name && Number.isFinite(g.target));
  if (!txs.length && !goals.length) throw new Error('empty');
  return {
    tx: Object.fromEntries(txs.map((t) => [t.id, t])),
    goals: Object.fromEntries(goals.map((g) => [g.id, g])),
    settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : null,
  };
}

// ---- Tóm tắt tháng để dán vào AI ----
export function monthText({ txs, goals, settings }, ym) {
  const { names, budgets, opening } = settings;
  const m = monthSummary(txs, ym);
  const p = monthSummary(txs, shiftMonth(ym, -1));
  const pct = (r) => (r === null ? 'chưa tính được' : `${Math.round(r * 1000) / 10}%`);
  const L = [];
  L.push(`TÓM TẮT TÀI CHÍNH GIA ĐÌNH – ${monthLabel(ym).toUpperCase()} (tính đến ${dmy(today())}, đơn vị VNĐ)`, '');
  L.push(`Tổng thu: ${money(m.income)} (tháng trước ${money(p.income)})`);
  L.push(`Tổng chi: ${money(m.spend)} (tháng trước ${money(p.spend)}), trong đó chung ${money(m.shared)}, riêng ${money(m.personal)}`);
  L.push(`Đã gửi tiết kiệm, đầu tư: ${money(m.saved)} (không tính vào tổng chi)`);
  L.push(`Tỷ lệ tiết kiệm (thu trừ chi, chia thu): ${pct(m.rate)} (tháng trước ${pct(p.rate)})`);
  const b = balances(txs, opening);
  L.push(`Số dư hiện tại: ${walletName('chong', names)} ${money(b.chong)}; ${walletName('vo', names)} ${money(b.vo)}; tổng ${money(b.chong + b.vo)}`, '');
  L.push('Ngân sách theo nhóm (đã dùng / ngân sách):');
  for (const g of GROUPS) {
    const s = m.groups[g.id];
    L.push(`- ${g.name}: ${money(s)} / ${budgets[g.id] ? `${money(budgets[g.id])} (${Math.round((s / budgets[g.id]) * 100)}%)` : 'chưa đặt'}`);
  }
  L.push('', 'Hai vợ chồng:');
  for (const who of ['chong', 'vo']) {
    const x = byPerson(m.list, who);
    L.push(`- ${names[who]}: thu ${money(x.income)}; chi việc chung ${money(x.shared)}; góp tiết kiệm ${money(x.saved)}; chi riêng ${money(x.personal)}`);
  }
  const top = m.list.filter((t) => t.type === 'chi').sort((a, z) => z.amount - a.amount).slice(0, 8);
  if (top.length) {
    L.push('', 'Các khoản lớn nhất:');
    for (const t of top) L.push(`- ${dmy(t.date)}: ${catOf(t).name}${t.note ? ` (${t.note})` : ''} ${money(t.amount)}`);
  }
  if (goals.length) {
    L.push('', 'Mục tiêu tiết kiệm:');
    for (const g of goals) {
      const x = goalProgress(g, txs);
      L.push(`- ${g.name}: ${money(x.saved)} / ${money(g.target)} (${Math.round(x.pct)}%)${x.perMonth ? `, cần góp thêm khoảng ${money(x.perMonth)}/tháng` : ''}`);
    }
  }
  L.push('', 'Hãy đóng vai chuyên gia tài chính gia đình tại Việt Nam: (1) nhận xét tháng này, (2) chỉ ra 3 khoản có thể tối ưu kèm số tiền cụ thể, (3) đề xuất ngân sách từng nhóm cho tháng sau.');
  return L.join('\n');
}

// ---- Lưu file: Artifact dùng khả năng downloads của Claude, còn lại dùng trình duyệt ----
export const inArtifact = import.meta.env?.MODE === 'artifact';

export async function saveFile(filename, data, mime) {
  if (inArtifact) {
    const downloads = await Promise.race([window.claude?.use?.('downloads'), new Promise((r) => setTimeout(r, 8000, null))]);
    if (!downloads) throw new Error('unavailable');
    await downloads.save({ filename, data: new Blob([data], { type: mime }) });
    return;
  }
  const file = new File([data], filename, { type: mime });
  // App đã cài trên iPhone không tải file trực tiếp được, nên mở bảng Chia sẻ để "Lưu vào Tệp".
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
