import { useMemo, useState } from 'react';
import { CircleCheck, TriangleAlert, OctagonAlert, Pencil, CircleDashed, PiggyBank, ChevronDown } from 'lucide-react';
import { GROUPS, SAVING, walletName } from '../lib/categories.js';
import { balances, budgetState, isSpend, monthSummary, newestFirst, pace } from '../lib/finance.js';
import { unpaid } from '../lib/fixed.js';
import { money, monthOf, today, vnd } from '../lib/format.js';
import { Button, Card, CardHead, Dot, MonthPicker, Note, cx, useApp } from '../ui/kit.jsx';
import { NamesSheet } from './Settings.jsx';
import BudgetSheet from './Budget.jsx';
import { DueCard } from './Fixed.jsx';
import TxRow from './TxRow.jsx';

export default function Dashboard() {
  const { txs, state, settings, names, month, setMonth, openEntry, go, startReal, oldPot } = useApp();
  const [sheet, setSheet] = useState(null);
  const now = today();
  const current = month === monthOf(now);
  const m = useMemo(() => monthSummary(txs, month), [txs, month]);
  const bal = useMemo(() => balances(txs, settings.opening), [txs, settings.opening]);
  const reserved = current ? unpaid(settings.fixed, state.tx, now, settings.budgets) : 0;
  const p = pace(m, settings.budgets, month, reserved);
  const sorted = useMemo(() => [...m.list].sort(newestFirst), [m]);
  const todays = current ? sorted.filter((t) => t.date === now) : [];
  const spentToday = todays.filter(isSpend).reduce((a, t) => a + t.amount, 0);
  const rows = todays.length ? todays : sorted.slice(0, 5);

  return (
    <>
      <section className="bg-hero pb-6 text-white">
        <div className="mx-auto max-w-[1080px] px-4 lg:px-8">
          <div className="-ml-3 mb-2 flex min-h-11 items-center"><MonthPicker light month={month} onChange={setMonth} /></div>
          <p className="text-herosub">{!p ? 'Đã chi trong tháng' : p.left < 0 ? 'Đã chi vượt ngân sách' : current ? 'Còn được chi' : 'Cuối tháng còn dư ngân sách'}</p>
          <p id="con-chi" className="num text-[44px] font-bold leading-tight sm:text-[56px]">{money(p ? Math.abs(p.left) : m.spend)} <span className="text-2xl font-semibold text-herosub">₫</span></p>
          {!p && <button type="button" onClick={() => setSheet('budget')} className="min-h-11 text-left font-semibold underline underline-offset-4">Đặt ngân sách để biết còn được chi bao nhiêu</button>}
          {p && p.days > 0 && p.left > 0 && <p className="num text-herosub">Khoảng <b className="font-semibold text-white">{vnd(Math.round(p.perDay / 1000) * 1000)}</b> mỗi ngày, còn {p.days} ngày{reserved > 0 && <span className="block text-sm">Đã chừa {vnd(reserved)} cho khoản cố định chưa trả</span>}</p>}
          <div id="so-du" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-herotint pt-3 text-sm text-herosub">
            {['chong', 'vo'].map((w) => <span key={w} className="flex items-center gap-2"><Dot who={w} />{walletName(w, names)} <b className="num font-semibold text-white">{vnd(bal[w])}</b></span>)}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1080px] space-y-4 px-4 py-4 lg:px-8 lg:py-6">
        {settings.sample && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line px-4 py-2 text-sm">
            <span>Đang xem dữ liệu mẫu</span>
            <button type="button" onClick={startReal} className="min-h-11 font-semibold text-brand underline underline-offset-4">Bắt đầu dùng thật</button>
          </div>
        )}
        {oldPot > 0 && (
          <div className="rounded-2xl bg-warnbg p-4 text-sm text-warntext">
            <p>App không còn Quỹ chung. {vnd(oldPot)} ban đầu của quỹ đang được cộng vào {walletName('chong', names)}. Bạn xem lại số tiền thật của từng ví nhé.</p>
            <button type="button" onClick={() => setSheet('names')} className="min-h-11 font-semibold underline underline-offset-4">Sửa số dư từng ví</button>
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="space-y-4">
            {current && <DueCard />}
            <Budgets m={m} onEdit={() => setSheet('budget')} />
          </div>
          <Card>
            <CardHead title={todays.length ? 'Hôm nay' : 'Gần đây'}><button type="button" onClick={() => go('lich-su')} className="min-h-11 text-sm font-semibold text-brand">Xem tất cả</button></CardHead>
            {spentToday > 0 && <p className="num -mt-1 mb-1 text-[15px] text-sub">Đã chi <b className="font-semibold text-ink">{vnd(spentToday)}</b></p>}
            {rows.length ? <div className="-mx-2">{rows.map((t) => <TxRow key={t.id} t={t} compact={!todays.length} plain={todays.length > 0} />)}</div> : (
              <div className="py-4 text-center"><Note className="mb-3">Tháng này chưa có giao dịch nào.</Note><Button onClick={() => openEntry()}>Thêm khoản đầu tiên</Button></div>
            )}
          </Card>
        </div>
      </div>
      {sheet === 'names' && <NamesSheet onClose={() => setSheet(null)} />}
      {sheet === 'budget' && <BudgetSheet onClose={() => setSheet(null)} />}
    </>
  );
}

const LEVEL = {
  green: { text: 'An toàn', Icon: CircleCheck, bar: 'bg-ok', track: 'bg-okbg', ink: 'text-oktext' },
  yellow: { text: 'Cảnh báo', Icon: TriangleAlert, bar: 'bg-warn', track: 'bg-warnbg', ink: 'text-warntext' },
  red: { text: 'Sắp hết', Icon: OctagonAlert, bar: 'bg-bad', track: 'bg-badbg', ink: 'text-badtext' },
  none: { text: 'Chưa đặt', Icon: CircleDashed, bar: 'bg-line', track: 'bg-tint', ink: 'text-sub' },
};

function Budgets({ m, onEdit }) {
  const { settings: { budgets } } = useApp();
  const [all, setAll] = useState(false);
  const pct = (g) => budgetState(m.groups[g.id], budgets[g.id]).pct ?? -1;
  const watch = GROUPS.filter((g) => g.id !== SAVING && pct(g) >= 70).sort((a, b) => pct(b) - pct(a));
  const any = GROUPS.some((g) => budgets[g.id] > 0);
  const list = all ? GROUPS : watch;
  return (
    <Card>
      <CardHead title={all ? 'Ngân sách tháng' : 'Cần chú ý'}><button type="button" onClick={onEdit} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand"><Pencil size={15} />Sửa<span className="sr-only"> ngân sách</span></button></CardHead>
      {list.length > 0 && <ul className="space-y-4">{list.map((g) => <BudgetRow key={g.id} g={g} spent={m.groups[g.id]} budget={budgets[g.id] || 0} />)}</ul>}
      {!list.length && <p className="flex items-center gap-2 text-[15px]">{any ? <><CircleCheck size={19} className="shrink-0 text-oktext" />Mọi mục đều trong ngân sách</> : <span className="text-sub">Chưa đặt ngân sách cho mục nào.</span>}</p>}
      <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="-mb-2 mt-2 flex min-h-11 w-full items-center gap-1 text-sm font-semibold text-brand">{all ? 'Thu gọn' : `Xem cả ${GROUPS.length} mục`}<ChevronDown size={17} className={cx('transition', all && 'rotate-180')} /></button>
    </Card>
  );
}

function BudgetRow({ g, spent, budget }) {
  const { pct, level } = budgetState(spent, budget);
  // Nhóm tiết kiệm là đích cần đạt nên càng đầy càng tốt, không báo đỏ.
  const saving = g.id === SAVING && pct !== null;
  const L = saving ? { text: pct >= 100 ? 'Đạt mục tiêu' : 'Đang góp', Icon: pct >= 100 ? CircleCheck : PiggyBank, bar: 'bg-brand', track: 'bg-tint', ink: pct >= 100 ? 'text-oktext' : 'text-sub' } : pct > 100 ? { ...LEVEL.red, text: 'Vượt mức' } : LEVEL[level];
  const Icon = g.icon;
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-3">
      <span className="grid size-10 place-items-center rounded-full bg-tint"><Icon size={19} /></span>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-medium leading-snug">{g.name}</span>
          <span className={cx('flex shrink-0 items-center gap-1 self-start text-sm font-semibold', L.ink)}><L.Icon size={15} />{L.text}</span>
        </div>
        <div role="progressbar" aria-label={g.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(pct || 0))} aria-valuetext={`${Math.round(pct || 0)}%, ${L.text}`} className={cx('my-1.5 h-2.5 overflow-hidden rounded-full', L.track)}>
          <div className={cx('h-full rounded-full transition-[width]', L.bar)} style={{ width: `${Math.min(100, pct || 0)}%` }} />
        </div>
        <div className="num flex justify-between gap-2 text-sm text-sub"><span><b className="font-semibold text-ink">{money(spent)}</b>{budget ? ` / ${vnd(budget)}` : ' ₫'}</span>{pct !== null && <span>{Math.round(pct)}%</span>}</div>
      </div>
    </li>
  );
}
