// Khoản cố định hằng tháng: thẻ nhắc trên Tổng quan và bảng khai báo.
import { useMemo, useState } from 'react';
import { CalendarClock, Check, ChevronRight, Plus, X } from 'lucide-react';
import { CATS, GROUPS, catOf } from '../lib/categories.js';
import { buildTx } from '../lib/entry.js';
import { dueNow, firstMonth, fixedTx, suggestFixed } from '../lib/fixed.js';
import { money, monthLabel, newId, short, today, vnd } from '../lib/format.js';
import { Button, Card, CardHead, Field, IconButton, MoneyInput, Note, Segmented, Sheet, cx, useApp } from '../ui/kit.jsx';

const when = (n) => (n > 0 ? `Còn ${n} ngày` : n === 0 ? 'Đến hạn hôm nay' : `Quá hạn ${-n} ngày`);

export function DueCard() {
  const { settings, state, store, toast, openEntry } = useApp();
  const [manage, setManage] = useState(false);
  const due = dueNow(settings.fixed, state.tx, today());
  const pay = ({ f, ym }) => {
    const t = buildTx(fixedTx(f, ym, today()));
    store.put('tx', t);
    toast(`Đã ghi: ${f.name} ${short(f.amount)}`, () => store.remove('tx', t.id));
  };
  const skip = ({ f, ym }) => {
    const before = settings.fixed;
    store.saveSettings({ fixed: before.map((x) => (x.id === f.id ? { ...x, skip: ym } : x)) });
    toast(`Bỏ qua ${f.name} ${monthLabel(ym).toLowerCase()}`, () => store.saveSettings({ fixed: before }));
  };
  if (!due.length && settings.fixed.length) return null;
  return (
    <>
      {due.length ? (
        <Card>
          <CardHead title="Đến ngày trả"><button type="button" onClick={() => setManage(true)} className="min-h-11 text-sm font-semibold text-brand">Sửa</button></CardHead>
          <ul className="space-y-3">
            {due.map((x) => (
              <li key={x.f.id + x.ym} className="flex items-center gap-1">
                <button type="button" onClick={() => openEntry(fixedTx(x.f, x.ym, today()))} className="flex-1 text-left" title="Chạm để sửa số tiền trước khi ghi">
                  <span className="block text-[15px] font-medium leading-snug">{x.f.name}</span>
                  <span className="num block text-sm text-sub"><b className="font-semibold text-ink">{vnd(x.f.amount)}</b> · <span className={cx(x.days < 0 && 'font-medium text-badtext')}>{when(x.days)}</span></span>
                </button>
                <IconButton label={`Bỏ qua ${x.f.name} tháng này`} onClick={() => skip(x)} className="shrink-0 text-sub"><X size={18} /></IconButton>
                <Button className="shrink-0" onClick={() => pay(x)}><Check size={18} />Đã trả</Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <button type="button" onClick={() => setManage(true)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line px-4 py-2 text-left text-[15px]"><CalendarClock size={20} className="shrink-0 text-brand" /><span className="flex-1">Nhắc tiền nhà, internet, học phí hằng tháng</span><ChevronRight size={18} className="shrink-0 text-sub" /></button>
      )}
      {manage && <FixedSheet onClose={() => setManage(false)} />}
    </>
  );
}

export default function FixedSheet({ onClose }) {
  const { settings, store, txs, me, names, toast } = useApp();
  const { fixed } = settings;
  const [edit, setEdit] = useState(null);
  const hints = useMemo(() => suggestFixed(txs, fixed, today()), [txs, fixed]);
  const put = (f) => { store.saveSettings({ fixed: [...fixed.filter((x) => x.id !== f.id), f].sort((a, b) => a.day - b.day) }); toast(`Đã lưu: ${f.name}`); };
  return (
    <Sheet title="Khoản cố định hằng tháng" onClose={onClose}>
      {fixed.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {fixed.map((f) => {
            const Icon = catOf({ type: 'chi', cat: f.cat }).icon;
            return (
              <li key={f.id}>
                <button type="button" onClick={() => setEdit(f)} className="flex w-full items-center gap-3 py-2.5 text-left">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint"><Icon size={19} /></span>
                  <span className="flex-1"><span className="block font-medium leading-snug">{f.name}</span><span className="block text-sm text-sub">Ngày {f.day} · {names[f.who]}</span></span>
                  <b className="num font-semibold">{money(f.amount)}</b><ChevronRight size={18} className="shrink-0 text-sub" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!fixed.length && <Note className="mb-4">Khai báo một lần. Trước ngày trả 3 ngày, app nhắc ở Tổng quan, bấm “Đã trả” là ghi xong.</Note>}
      <Button className="mb-5 w-full" onClick={() => setEdit({ name: '', cat: 'nha', amount: 0, day: Number(today().slice(8)), who: me, purpose: 'chung' })}><Plus size={18} />Thêm khoản cố định</Button>
      {hints.length > 0 && (
        <>
          <h3 className="mb-1 text-sm font-medium text-sub">Khoản tháng nào cũng có trong sổ, chạm để thêm</h3>
          <ul className="space-y-2">{hints.map((h) => (
            <li key={h.name}><button type="button" onClick={() => setEdit(h)} className="flex min-h-12 w-full items-center gap-2 rounded-xl border border-line px-3 py-2 text-left text-[15px]"><Plus size={17} className="shrink-0 text-brand" /><span className="flex-1 leading-snug">{h.name}</span><span className="num shrink-0 text-sm text-sub">ngày {h.day} · <b className="font-semibold text-ink">{short(h.amount)}</b></span></button></li>
          ))}</ul>
        </>
      )}
      {edit && <FixedForm item={edit} onClose={() => setEdit(null)} onSave={put} onRemove={(f) => { const before = fixed; store.saveSettings({ fixed: fixed.filter((x) => x.id !== f.id) }); toast(`Đã xóa: ${f.name}`, () => store.saveSettings({ fixed: before })); }} />}
    </Sheet>
  );
}

function FixedForm({ item, onClose, onSave, onRemove }) {
  const { names } = useApp();
  const [f, set] = useState(item);
  const [error, setError] = useState('');
  const up = (p) => { setError(''); set({ ...f, ...p }); };
  const since = item.id && f.day === item.day ? item.since : firstMonth(f.day, today());
  const save = () => {
    if (!f.name.trim()) return setError('Bạn chưa đặt tên khoản.');
    if (!f.amount) return setError('Bạn chưa nhập số tiền.');
    onSave({ ...f, id: f.id || newId(), name: f.name.trim(), since });
    onClose();
  };
  return (
    <Sheet title={item.id ? 'Sửa khoản cố định' : 'Khoản cố định mới'} onClose={onClose} footer={<><p role="alert" className={cx('text-center text-sm font-medium text-badtext', error && 'mb-2')}>{error}</p><div className="flex gap-2">{item.id && <Button kind="bad" onClick={() => { onRemove(item); onClose(); }}>Xóa</Button>}<Button className="flex-1" onClick={save}>Lưu</Button></div></>}>
      <div className="space-y-3">
        <Field label="Tên khoản"><input id="cd-ten" className="field" maxLength={60} placeholder="Ví dụ: Tiền thuê nhà" value={f.name} onChange={(e) => up({ name: e.target.value })} /></Field>
        <div className="grid grid-cols-[1fr_7em] gap-2">
          <Field label="Số tiền"><MoneyInput id="cd-tien" value={f.amount} onChange={(amount) => up({ amount })} /></Field>
          <Field label="Ngày trả"><select id="cd-ngay" className="field" value={f.day} onChange={(e) => up({ day: Number(e.target.value) })}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></Field>
        </div>
        <Field label="Danh mục">
          <select id="cd-muc" className="field" value={f.cat} onChange={(e) => up({ cat: e.target.value })}>
            {GROUPS.map((g) => { const l = CATS.filter((c) => c.group === g.id); return l.length > 0 && <optgroup key={g.id} label={g.name}>{l.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>; })}
          </select>
        </Field>
        <Segmented small label="Ai trả tiền" value={f.who} onChange={(who) => up({ who })} options={['chong', 'vo'].map((w) => ({ id: w, name: `${names[w]} trả`, dot: w }))} />
        <Segmented small label="Mục đích" value={f.purpose} onChange={(purpose) => up({ purpose })} options={[{ id: 'chung', name: 'Việc chung' }, { id: 'rieng', name: 'Việc riêng' }]} />
        <Note>Nhắc từ {monthLabel(since).toLowerCase()}. Tháng nào số tiền khác, chạm vào tên khoản để sửa trước khi ghi.</Note>
      </div>
    </Sheet>
  );
}
