import { useState } from 'react';
import { Plus, Pencil, House, LifeBuoy, Plane, Car, GraduationCap, Baby, PiggyBank, Gift } from 'lucide-react';
import { goalProgress } from '../lib/finance.js';
import { WITHDRAW } from '../lib/categories.js';
import { monthLabel, monthOf, newId, today, vnd } from '../lib/format.js';
import { Button, Card, Field, IconButton, MoneyInput, Note, Sheet, cx, useApp } from '../ui/kit.jsx';

const ICONS = { khancap: LifeBuoy, dulich: Plane, nha: House, xe: Car, hoc: GraduationCap, con: Baby, qua: Gift, khac: PiggyBank };
const ICON_NAMES = { khancap: 'Khẩn cấp', dulich: 'Du lịch', nha: 'Nhà cửa', xe: 'Xe', hoc: 'Học hành', con: 'Con cái', qua: 'Quà, lễ', khac: 'Khác' };

export default function Goals() {
  const { goals, txs, openEntry } = useApp();
  const [edit, setEdit] = useState(null);
  const all = goals.map((g) => ({ g, p: goalProgress(g, txs) }));
  const sum = all.reduce((a, x) => a + x.p.saved, 0);
  return (
    <div className="mx-auto max-w-[1080px] px-4 py-4 lg:px-8 lg:py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm text-sub">Đã để dành cho các mục tiêu</p><p className="num text-3xl font-bold">{vnd(sum)}</p></div>
        <Button kind="line" onClick={() => setEdit({})}><Plus size={18} />Mục tiêu mới</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {all.map(({ g, p }) => {
          const Icon = ICONS[g.icon] || PiggyBank;
          const done = p.saved >= g.target;
          return (
            <Card key={g.id} className="flex flex-col">
              <div className="flex items-start gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-tint"><Icon size={23} /></span>
                <div className="flex-1"><h2 className="text-lg font-semibold leading-tight">{g.name}</h2><p className="text-sm text-sub">{g.deadline ? `Hạn ${monthLabel(g.deadline).toLowerCase()}` : 'Không đặt hạn'}</p></div>
                <IconButton label={`Sửa ${g.name}`} onClick={() => setEdit(g)} className="-mr-2 -mt-1 text-sub"><Pencil size={17} /></IconButton>
              </div>
              <p className="num mt-4 flex items-baseline justify-between gap-2"><b className="text-2xl font-bold">{vnd(p.saved)}</b><span className="font-semibold">{Math.floor(p.pct)}%</span></p>
              <div role="progressbar" aria-label={g.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.floor(p.pct))} className="my-2 h-3 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${Math.min(100, p.pct)}%` }} /></div>
              <p className="num text-sm text-sub">{done ? 'Đã đạt mục tiêu, chúc mừng cả nhà!' : <>Còn thiếu {vnd(p.left)} để đủ {vnd(g.target)}</>}</p>
              <p className="num mb-4 mt-1 flex-1 text-sm">{!done && (p.perMonth ? <>Góp khoảng <b>{vnd(p.perMonth)}</b> mỗi tháng là kịp hạn</> : p.monthsLeft !== null && p.monthsLeft <= 0 ? 'Đã đến hạn, bạn có thể dời hạn hoặc góp nốt' : '')}</p>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <Button onClick={() => openEntry({ type: 'chi', cat: g.icon === 'khancap' ? 'khancap' : 'guitk', goalId: g.id, purpose: 'chung', note: `Góp: ${g.name}`, amount: p.perMonth || 0 })}>Góp thêm</Button>
                <Button kind="soft" disabled={p.saved <= 0} onClick={() => openEntry({ type: 'thu', cat: WITHDRAW, goalId: g.id, purpose: 'chung', note: `Rút: ${g.name}` })}>Rút</Button>
              </div>
            </Card>
          );
        })}
      </div>
      {!all.length && <Card className="py-10 text-center"><Note className="mb-3">Nên bắt đầu bằng quỹ khẩn cấp bằng 3 đến 6 tháng chi tiêu của gia đình.</Note><Button onClick={() => setEdit({ name: 'Quỹ khẩn cấp', icon: 'khancap' })}>Tạo quỹ khẩn cấp</Button></Card>}
      {edit && <GoalSheet goal={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function GoalSheet({ goal, onClose }) {
  const { store, toast } = useApp();
  const [g, set] = useState({ name: '', icon: 'khac', target: 0, initial: 0, deadline: '', ...goal });
  const [error, setError] = useState('');
  const up = (p) => { setError(''); set({ ...g, ...p }); };
  const save = () => {
    if (!g.name.trim()) return setError('Bạn chưa đặt tên mục tiêu.');
    if (!g.target) return setError('Bạn chưa nhập số tiền cần có.');
    store.put('goals', { ...g, name: g.name.trim(), id: g.id || newId(), createdAt: g.createdAt || Date.now() });
    toast('Đã lưu mục tiêu');
    onClose();
  };
  const del = () => {
    store.remove('goals', g.id);
    toast(`Đã xóa mục tiêu ${goal.name}`, () => store.put('goals', goal));
    onClose();
  };
  return (
    <Sheet title={goal.id ? 'Sửa mục tiêu' : 'Mục tiêu mới'} onClose={onClose} footer={<><p role="alert" className={cx('text-center text-sm font-medium text-badtext', error && 'mb-2')}>{error}</p><div className="flex gap-2">{goal.id && <Button kind="bad" onClick={del}>Xóa</Button>}<Button className="flex-1" onClick={save}>Lưu mục tiêu</Button></div></>}>
      <div className="space-y-3">
        <Field label="Tên mục tiêu"><input id="mt-ten" className="field" maxLength={60} placeholder="Ví dụ: Sửa nhà đón Tết" value={g.name} onChange={(e) => up({ name: e.target.value })} /></Field>
        <div role="radiogroup" aria-label="Biểu tượng" className="grid grid-cols-4 gap-1">
          {Object.entries(ICONS).map(([k, Icon]) => <button key={k} type="button" role="radio" aria-checked={g.icon === k} onClick={() => up({ icon: k })} className="flex flex-col items-center gap-1 py-1 text-xs"><span className={cx('grid size-11 place-items-center rounded-full', g.icon === k ? 'bg-brand text-onbrand' : 'bg-tint')}><Icon size={20} /></span>{ICON_NAMES[k]}</button>)}
        </div>
        <Field label="Số tiền cần có"><MoneyInput id="mt-can" value={g.target} onChange={(v) => up({ target: v })} /></Field>
        <Field label="Đã có sẵn từ trước" hint="Tiền để dành trước khi dùng app. Các lần góp sau được cộng tự động."><MoneyInput id="mt-co" value={g.initial} onChange={(v) => up({ initial: v })} /></Field>
        <Field label="Muốn đạt vào tháng"><input id="mt-han" type="month" className="field" min={monthOf(today())} value={g.deadline || ''} onChange={(e) => up({ deadline: e.target.value })} /></Field>
      </div>
    </Sheet>
  );
}
