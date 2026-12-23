import { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, ArrowUp, ArrowDown } from 'lucide-react';
import { GROUPS, SAVING, catOf } from '../lib/categories.js';
import { byPerson, isSpend, monthSummary } from '../lib/finance.js';
import { monthText, saveFile, toCSV, toXLSX } from '../lib/export.js';
import { money, monthLabel, monthOf, shiftMonth, short, today, vnd } from '../lib/format.js';
import { Button, Card, CardHead, CopyButton, Dot, MonthPicker, Note, Segmented, cx, useApp } from '../ui/kit.jsx';

export default function Report() {
  const { txs, goals, settings, names, month, setMonth, toast } = useApp();
  const [scope, setScope] = useState('all');
  const m = useMemo(() => monthSummary(txs, month), [txs, month]);
  const prev = useMemo(() => monthSummary(txs, shiftMonth(month, -1)), [txs, month]);
  const top = useMemo(() => {
    const by = {};
    for (const t of m.list.filter(isSpend)) by[t.cat] = (by[t.cat] || 0) + t.amount;
    return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [m]);
  const max = Math.max(1, ...top.map((x) => x[1]));

  const out = async (kind) => {
    const list = scope === 'all' ? txs : m.list;
    const name = `so-nha-minh-${scope === 'all' ? 'toan-bo-' + today() : month}.${kind}`;
    try {
      if (kind === 'xlsx') await saveFile(name, toXLSX(list, names), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      else await saveFile(name, toCSV(list, names), 'text/csv;charset=utf-8');
    } catch (e) {
      if (e?.name !== 'AbortError') toast(e?.message === 'unavailable' ? 'Chế độ xem này không cho tải file' : 'Chưa lưu được file');
    }
  };

  const vs = `T${Number(shiftMonth(month, -1).slice(5))}`;

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-4 lg:px-8 lg:py-6">
      <div className="-ml-3 mb-2"><MonthPicker month={month} onChange={setMonth} /></div>
      <h2 className="mb-4 text-2xl font-bold leading-tight sm:text-3xl">{headline(m, prev, month)}</h2>
      <dl className="mb-4 grid grid-cols-3 gap-2 sm:gap-4">
        <Stat label="Tổng thu" value={short(m.income)} full={m.income} now={m.income} before={prev.income} vs={vs} upGood />
        <Stat label="Tổng chi" value={short(m.spend)} full={m.spend} now={m.spend} before={prev.spend} vs={vs} />
        <Stat label="Để dành" value={short(m.saved)} full={m.saved} now={m.saved} before={prev.saved} vs={vs} upGood />
      </dl>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Trend />
          <Couple list={m.list} />
        </div>
        <div className="space-y-4">
          <Card>
            <CardHead title="Chi nhiều nhất" />
            {top.length ? <ul className="space-y-3">{top.map(([id, v]) => {
              const c = catOf({ type: 'chi', cat: id });
              return (
                <li key={id} className="grid grid-cols-[auto_1fr] items-center gap-x-3">
                  <span className="grid size-9 place-items-center rounded-full bg-tint"><c.icon size={17} /></span>
                  <div>
                    <div className="num flex justify-between gap-2 text-[15px]"><span>{c.name}</span><span className="font-semibold">{money(v)}</span></div>
                    <div className="mt-1 h-2 rounded-r bg-brand2" title={`${c.name}: ${vnd(v)}, ${Math.round((v / m.spend) * 100)}% tổng chi`} style={{ width: `${(v / max) * 100}%` }} />
                  </div>
                </li>
              );
            })}</ul> : <Note>Chưa có khoản chi nào trong tháng này.</Note>}
          </Card>
          <Card>
            <CardHead title="So với tháng trước" />
            <table className="num w-full text-[15px]">
              <thead className="text-left text-sm text-sub"><tr><th className="pb-2 font-medium">Nhóm</th><th className="pb-2 whitespace-nowrap text-right font-medium">Tháng này</th><th className="pb-2 pl-3 whitespace-nowrap text-right font-medium">Thay đổi</th></tr></thead>
              <tbody>
                {GROUPS.map((g) => <Diff key={g.id} name={g.name} now={m.groups[g.id]} before={prev.groups[g.id]} upGood={g.id === SAVING} />)}
              </tbody>
            </table>
          </Card>
          <Card>
            <CardHead title="Xuất và chia sẻ" />
            <CopyButton kind="main" className="mb-1 w-full" text={() => monthText({ txs, goals, settings }, month)}>Chép tóm tắt tháng để hỏi AI</CopyButton>
            <Note className="mb-4">Gồm số liệu {monthLabel(month).toLowerCase()}, ngân sách, mục tiêu và sẵn câu hỏi. Chỉ cần dán vào Claude hoặc AI khác.</Note>
            <Segmented small label="Phạm vi xuất" value={scope} onChange={setScope} options={[{ id: 'all', name: 'Toàn bộ giao dịch' }, { id: 'month', name: monthLabel(month) }]} />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button kind="soft" onClick={() => out('xlsx')}><FileSpreadsheet size={18} />Excel</Button>
              <Button kind="soft" onClick={() => out('csv')}><FileText size={18} />CSV</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function headline(m, prev, month) {
  const part = month === monthOf(today()) ? 'Tính đến hôm nay' : monthLabel(month);
  if (!m.list.length) return `${monthLabel(month)} chưa có giao dịch`;
  if (m.rate === null) return `${part}, cả nhà đã chi ${vnd(m.spend)}`;
  if (m.rate < 0) return `${part}, chi vượt thu ${vnd(m.spend - m.income)}`;
  return `${part}, cả nhà giữ lại ${Math.round(m.rate * 100)}% thu nhập`;
}

function Diff({ name, now, before, upGood }) {
  const d = now - before;
  const good = d > 0 === !!upGood;
  return (
    <tr className="border-t border-line">
      <td className="py-2.5 pr-2 leading-snug">{name}</td>
      <td className="py-2.5 text-right font-semibold">{short(now)}</td>
      <td className={cx('py-2.5 pl-3 text-right', d === 0 ? 'text-sub' : good ? 'text-oktext' : 'text-badtext')}>{d === 0 ? 'như cũ' : <span className="inline-flex items-center gap-0.5">{d > 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}{short(Math.abs(d))}</span>}</td>
    </tr>
  );
}

function Trend() {
  const { txs, month, setMonth } = useApp();
  const end = monthOf(today());
  const [hover, setHover] = useState(null);
  const data = useMemo(() => [5, 4, 3, 2, 1, 0].map((i) => ({ ym: shiftMonth(end, -i), ...monthSummary(txs, shiftMonth(end, -i)) })), [txs, end]);
  const top = Math.max(1, ...data.flatMap((d) => [d.income, d.spend]));
  const step = [1e6, 2e6, 5e6, 1e7, 2e7, 5e7, 1e8, 2e8, 5e8, 1e9].find((s) => top / s <= 4) || top / 3;
  const max = Math.ceil(top / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const show = data.find((d) => d.ym === (hover || month)) || data.at(-1);
  return (
    <Card>
      <CardHead title="Thu và chi 6 tháng"><div className="flex gap-4 text-sm"><span className="flex items-center gap-1.5"><Dot who="thu" />Thu</span><span className="flex items-center gap-1.5"><Dot who="chi" />Chi</span></div></CardHead>
      <p className="num mb-3 text-sm" aria-live="polite"><b className="font-semibold">{monthLabel(show.ym)}</b>: thu {vnd(show.income)}, chi {vnd(show.spend)}{show.rate !== null && `, giữ lại ${Math.round(show.rate * 100)}%`}</p>
      <div className="grid grid-cols-[2.6em_1fr]">
        <div className="relative h-44 text-xs text-sub">{ticks.map((t) => <span key={t} className="num absolute right-2 translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>{short(t)}</span>)}</div>
        <div className="relative h-44">
          {ticks.map((t) => <span key={t} className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / max) * 100}%` }} />)}
          <div className="absolute inset-0 flex" onPointerLeave={() => setHover(null)}>
            {data.map((d) => (
              <button key={d.ym} type="button" aria-label={`${monthLabel(d.ym)}: thu ${vnd(d.income)}, chi ${vnd(d.spend)}`} onClick={() => setMonth(d.ym)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(d.ym)} onFocus={() => setHover(d.ym)} onBlur={() => setHover(null)}
                className={cx('flex h-full flex-1 items-end justify-center gap-0.5 rounded-t-lg', (hover || month) === d.ym && 'bg-tint/70')}>
                <span className="w-[34%] max-w-6 rounded-t bg-brand" style={{ height: `${(d.income / max) * 100}%` }} />
                <span className="w-[34%] max-w-6 rounded-t bg-brand2" style={{ height: `${(d.spend / max) * 100}%` }} />
              </button>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-1 flex text-center text-xs">{data.map((d) => <span key={d.ym} className={cx('flex-1', month === d.ym ? 'font-semibold' : 'text-sub')}>Th {Number(d.ym.slice(5))}</span>)}</div>
      </div>
    </Card>
  );
}

function Stat({ label, value, full, now, before, vs, upGood }) {
  const diff = before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="rounded-xl bg-card p-3" title={vnd(full)}>
      <dt className="text-sm text-sub">{label}</dt>
      <dd className="num text-xl font-bold sm:text-2xl">{value}</dd>
      <dd className="num text-xs text-sub">{diff === null ? 'trong tháng' : diff === 0 ? `bằng ${vs}` : <>{diff > 0 ? '▲' : '▼'} {Math.abs(diff)}% so {vs}<span className="sr-only">, {(diff > 0) === !!upGood ? 'tốt' : 'cần chú ý'}</span></>}</dd>
    </div>
  );
}

function Couple({ list }) {
  const { names } = useApp();
  const a = byPerson(list, 'chong');
  const b = byPerson(list, 'vo');
  const rows = [
    ['Thu nhập', 'income', 'Tiền mỗi người kiếm về'],
    ['Chi việc chung', 'shared', 'Chợ búa, nhà cửa, con cái và việc cả nhà'],
    ['Góp tiết kiệm', 'saved', 'Đã trừ phần rút ra trong tháng'],
    ['Chi riêng', 'personal', ''],
  ];
  const max = Math.max(1, ...rows.flatMap(([, k]) => [a[k], b[k]]));
  return (
    <Card>
      <CardHead title={`${names.chong} và ${names.vo}`}>
        <div className="flex gap-4 text-sm">{['chong', 'vo'].map((w) => <span key={w} className="flex items-center gap-1.5"><Dot who={w} />{names[w]}</span>)}</div>
      </CardHead>
      <div className="space-y-4">
        {rows.map(([label, k, hint]) => (
          <div key={k}>
            <p className="text-[15px] font-medium">{label}{hint && <span className="block text-xs font-normal text-sub">{hint}</span>}</p>
            <div className="mt-1.5 space-y-0.5">
              {[['chong', a[k]], ['vo', b[k]]].map(([w, v]) => (
                <div key={w} className="group flex items-center gap-2" title={`${names[w]}: ${vnd(v)}`}>
                  <span className="sr-only">{names[w]}</span>
                  <div className="h-4 rounded-r" style={{ width: `calc((100% - 7.2em) * ${Math.max(0, v) / max})`, minWidth: v > 0 ? 3 : 0, background: `var(--${w})` }} />
                  <span className="num text-sm">{money(v)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
