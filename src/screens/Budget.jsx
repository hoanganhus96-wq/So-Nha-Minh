// Ngân sách tháng: đổi tên, thêm, bớt các mục và danh mục bên trong, đặt số tiền.
import { useMemo, useState } from 'react';
import { ChevronDown, EyeOff, FolderInput, Plus, Trash2 } from 'lucide-react';
import { ALL_CATS, FIXED, GROUPS, SAVING } from '../lib/categories.js';
import { suggestBudgets } from '../lib/finance.js';
import { monthOf, newId, today } from '../lib/format.js';
import { Button, IconButton, MoneyInput, Note, Sheet, cx, useApp } from '../ui/kit.jsx';

export default function BudgetSheet({ onClose }) {
  const { settings, store, txs, toast } = useApp();
  const [money, setMoney] = useState(settings.budgets);
  const [groups, setGroups] = useState(() => GROUPS.map(({ id, name }) => ({ id, name })));
  const [cats, setCats] = useState(() => ALL_CATS.map(({ id, name, group, hidden }) => ({ id, name, group, hidden })));
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const hint = useMemo(() => suggestBudgets(txs, monthOf(today())), [txs]);

  const edit = (set) => (id, p) => { setError(''); set((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x))); };
  const editGroup = edit(setGroups);
  const editCat = edit(setCats);
  const spending = groups.filter((g) => g.id !== SAVING);
  const addGroup = () => {
    const id = newId();
    setGroups([...groups, { id, name: '' }]);
    setOpen(id);
    setTimeout(() => document.getElementById(`muc-${id}`)?.focus(), 50);
  };
  const removeGroup = (g) => {
    const to = spending.filter((x) => x.id !== g.id).at(-1);
    setCats((l) => l.map((c) => (c.group === g.id ? { ...c, group: to.id } : c)));
    setGroups((l) => l.filter((x) => x.id !== g.id));
    toast(`Danh mục của “${g.name || 'mục này'}” chuyển sang “${to.name}”`);
  };
  const addCat = (group) => {
    const id = newId();
    setCats([...cats, { id, name: '', group, hidden: false }]);
    setTimeout(() => document.getElementById(`dm-${id}`)?.focus(), 50);
  };

  const save = () => {
    const noName = groups.find((g) => !g.name.trim());
    if (noName) { setError('Có mục chưa đặt tên.'); return document.getElementById(`muc-${noName.id}`)?.focus(); }
    const before = { budgets: settings.budgets, content: settings.content };
    const trim = (l) => l.map((x) => ({ ...x, name: x.name.trim() }));
    store.saveSettings({ budgets: money, content: { groups: trim(groups), cats: trim(cats).filter((c) => c.name) } });
    toast('Đã lưu ngân sách', () => store.saveSettings(before));
    onClose();
  };

  return (
    <Sheet title="Ngân sách tháng" onClose={onClose} footer={<><p role="alert" className={cx('text-center text-sm font-medium text-badtext', error && 'mb-2')}>{error}</p><Button className="w-full" onClick={save}>Lưu ngân sách</Button></>}>
      <Note className="mb-3">Chạm vào tên để sửa. Hai máy dùng chung các tên này.</Note>
      {hint && <Button kind="soft" className="mb-4 w-full" onClick={() => setMoney({ ...money, ...hint })}>Điền theo trung bình 3 tháng</Button>}
      <ul className="space-y-3">
        {groups.map((g) => {
          const inside = cats.filter((c) => c.group === g.id);
          const shown = inside.filter((c) => !c.hidden);
          const hidden = inside.filter((c) => c.hidden);
          const on = open === g.id;
          return (
            <li key={g.id} className="rounded-2xl border border-line p-3">
                              <input id={`muc-${g.id}`} aria-label="Tên mục" placeholder="Tên mục" maxLength={40} value={g.name} onChange={(e) => editGroup(g.id, { name: e.target.value })} className="field font-semibold" />
              <label className="mt-2 grid grid-cols-[1fr_9.5em] items-center gap-2 text-sm text-sub"><span>{g.id === SAVING ? 'Muốn để dành mỗi tháng' : 'Được chi mỗi tháng'}</span>
                <MoneyInput id={`ns-${g.id}`} aria-label={`Ngân sách ${g.name}`} value={money[g.id]} onChange={(v) => setMoney({ ...money, [g.id]: v })} className="field text-right text-base text-ink" />
              </label>
              {g.id === SAVING && <Note className="mt-1">Mục này không tính vào tổng chi.</Note>}
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : g.id)} className="mt-1 flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm text-sub">
                <span className={cx(!on && 'line-clamp-2')}>{on ? 'Danh mục trong mục này' : shown.map((c) => c.name).filter(Boolean).join(', ') || 'Chưa có danh mục'}</span>
                <ChevronDown size={18} className={cx('shrink-0 transition', on && 'rotate-180')} />
              </button>
              {on && (
                <div className="space-y-2">
                  {shown.map((c) => (
                    <div key={c.id} className="flex items-center gap-1.5">
                      <input id={`dm-${c.id}`} aria-label="Tên danh mục" placeholder="Tên danh mục" maxLength={24} value={c.name} onChange={(e) => editCat(c.id, { name: e.target.value })} className="field min-w-0 flex-1" />
                      {!FIXED.includes(c.id) && (
                        <>
                          <span className="relative grid size-11 shrink-0 place-items-center rounded-xl text-sub focus-within:outline-2 focus-within:outline-brand" title="Chuyển sang mục khác">
                            <FolderInput size={18} />
                            <select aria-label={`Chuyển ${c.name} sang mục khác`} value={c.group} onChange={(e) => editCat(c.id, { group: e.target.value })} className="absolute inset-0 cursor-pointer text-base opacity-0">
                              {groups.map((x) => <option key={x.id} value={x.id}>{x.name || 'Mục mới'}</option>)}
                            </select>
                          </span>
                          <IconButton label={`Ẩn ${c.name}`} onClick={() => editCat(c.id, { hidden: true })} className="shrink-0 text-sub"><EyeOff size={18} /></IconButton>
                        </>
                      )}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button kind="soft" onClick={() => addCat(g.id)}><Plus size={17} />Thêm danh mục</Button>
                    {g.id !== SAVING && spending.length > 1 && <Button kind="soft" onClick={() => removeGroup(g)}><Trash2 size={17} />Xóa mục này</Button>}
                  </div>
                  {hidden.length > 0 && <p className="text-sm text-sub">Đã ẩn, chạm để hiện lại: {hidden.map((c) => <button key={c.id} type="button" onClick={() => editCat(c.id, { hidden: false })} className="mr-3 min-h-11 font-medium text-brand underline underline-offset-4">{c.name || 'Danh mục'}</button>)}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Button kind="line" className="mt-3 w-full" onClick={addGroup}><Plus size={18} />Thêm mục ngân sách</Button>
    </Sheet>
  );
}
