import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { catOf, groupName, groupOf } from '../lib/categories.js';
import { isIncome, isSpend, newestFirst } from '../lib/finance.js';
import { txRows } from '../lib/export.js';
import { dayLabel, monthLabel, monthOf, plain, today, vnd } from '../lib/format.js';
import { Button, IconButton, Note, cx, useApp } from '../ui/kit.jsx';
import TxRow from './TxRow.jsx';

const PAGE = 80;
const BLANK = { who: '', purpose: '', type: '' };

export default function History() {
  const { txs, names, month, setMonth, openEntry } = useApp();
  const [q, setQ] = useState('');
  const [f, setF] = useState(BLANK);
  const [allMonths, setAllMonths] = useState(false);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const dq = useDeferredValue(q);
  const active = Object.values(f).filter(Boolean).length;

  const months = useMemo(() => [...new Set([monthOf(today()), month, ...txs.map((t) => monthOf(t.date))])].sort().reverse(), [txs, month]);
  const list = useMemo(() => {
    const words = plain(dq).split(/\s+/).filter(Boolean);
    return txs.filter((t) =>
      (allMonths || monthOf(t.date) === month) &&
      (!f.who || t.who === f.who) &&
      (!f.purpose || (t.type !== 'chuyen' && t.purpose === f.purpose)) &&
      (!f.type || t.type === f.type) &&
      (!words.length || ((text) => words.every((w) => text.includes(w)))(plain(`${t.note} ${catOf(t).name} ${groupName(groupOf(t))} ${t.amount}`))),
    ).sort(newestFirst);
  }, [txs, dq, f, month, allMonths]);
  useEffect(() => setLimit(PAGE), [list]);

  // Khi người xem xuất trang Artifact thành Markdown thì đưa đủ danh sách, không chỉ phần đang hiện.
  useEffect(() => {
    const cols = ['Ngày', 'Loại', 'Số tiền', 'Nhóm', 'Danh mục', 'Nguồn tiền', 'Chuyển đến', 'Ai', 'Mục đích', 'Ghi chú'];
    const h = (e) => e.detail.setRows('#ds-giao-dich', txRows(txs, names).map((r) => Object.fromEntries(r.map((v, i) => [cols[i], String(v)]))));
    addEventListener('claude:export', h);
    return () => removeEventListener('claude:export', h);
  }, [txs, names]);

  const days = useMemo(() => {
    const out = [];
    for (const t of list.slice(0, limit)) {
      if (out.at(-1)?.date !== t.date) out.push({ date: t.date, items: [] });
      out.at(-1).items.push(t);
    }
    return out;
  }, [list, limit]);
  const total = (fn) => list.filter(fn).reduce((a, t) => a + t.amount, 0);

  const chips = [
    ['who', 'Người chi/thu', [['chong', names.chong], ['vo', names.vo]]],
    ['purpose', 'Mục đích', [['chung', 'Chung'], ['rieng', 'Riêng']]],
    ['type', 'Loại', [['chi', 'Chi'], ['thu', 'Thu'], ['chuyen', 'Đưa tiền']]],
  ];

  return (
    <div className="mx-auto max-w-[820px] px-4 py-4 lg:px-8 lg:py-6">
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-[15px] text-sub" />
          <input id="tim" type="search" aria-label="Tìm giao dịch" placeholder="Tìm giao dịch" value={q} onChange={(e) => setQ(e.target.value)} className="field px-10 [&::-webkit-search-cancel-button]:hidden" />
          {q && <IconButton label="Xóa tìm kiếm" onClick={() => setQ('')} className="absolute right-0.5 top-0.5"><X size={17} /></IconButton>}
        </div>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cx('flex h-12 items-center gap-2 rounded-xl border px-3 font-medium', active ? 'border-brand' : 'border-line bg-card')}><SlidersHorizontal size={18} />Lọc{active > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand text-xs text-onbrand">{active}</span>}</button>
      </div>
      <select id="loc-thang" aria-label="Lọc theo tháng" value={allMonths ? '*' : month} onChange={(e) => { const v = e.target.value; setAllMonths(v === '*'); if (v !== '*') setMonth(v); }} className="field mb-3">
        <option value="*">Tất cả các tháng</option>
        {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
      </select>
      {open && (
        <div className="mb-3 space-y-3 rounded-2xl bg-card p-4">
          {chips.map(([k, label, opts]) => (
            <div key={k} className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
              <span className="w-28 text-sm text-sub max-sm:w-full">{label}</span>
              {opts.map(([v, name]) => <button key={v} type="button" aria-pressed={f[k] === v} onClick={() => setF({ ...f, [k]: f[k] === v ? '' : v })} className={cx('min-h-11 rounded-full border px-4 text-sm', f[k] === v ? 'border-brand bg-brand font-semibold text-onbrand' : 'border-line')}>{name}</button>)}
            </div>
          ))}
          {active > 0 && <button type="button" onClick={() => setF(BLANK)} className="min-h-11 text-sm font-semibold text-brand">Bỏ lọc</button>}
        </div>
      )}
      <p className="num mb-3 text-sm text-sub" aria-live="polite">{list.length} giao dịch · Thu <b className="font-semibold text-ink">{vnd(total(isIncome))}</b> · Chi <b className="font-semibold text-ink">{vnd(total(isSpend))}</b></p>

      <div id="ds-giao-dich" className="space-y-3">
        {days.map((d) => {
          const spent = d.items.filter(isSpend).reduce((a, t) => a + t.amount, 0);
          return (
            <section key={d.date} className="rounded-2xl bg-card px-2 pb-1 pt-3">
              <h2 className="mb-1 flex justify-between gap-2 px-2 text-sm font-semibold"><span>{dayLabel(d.date)}</span>{spent > 0 && <span className="num font-medium text-sub">Chi {vnd(spent)}</span>}</h2>
              {d.items.map((t) => <TxRow key={t.id} t={t} />)}
            </section>
          );
        })}
      </div>
      {!list.length && <div className="rounded-2xl bg-card p-8 text-center"><Note className="mb-3">{q || active ? 'Không có giao dịch nào khớp. Thử bỏ bớt bộ lọc hoặc chọn tất cả các tháng.' : 'Chưa có giao dịch nào trong tháng này.'}</Note>{!q && !active && <Button onClick={() => openEntry()}>Thêm giao dịch</Button>}</div>}
      {list.length > limit && <Button kind="line" className="mt-3 w-full" onClick={() => setLimit(limit + PAGE * 2)}>Xem thêm {list.length - limit} giao dịch</Button>}
    </div>
  );
}
