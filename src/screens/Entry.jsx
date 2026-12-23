// Nhập giao dịch: số tiền -> danh mục -> Lưu. Các mục còn lại đã chọn sẵn theo người dùng máy này.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Mic, Repeat, LayoutGrid } from 'lucide-react';
import { CATS, GROUPS, INCOME_CATS, SAVING, WITHDRAW, catOf } from '../lib/categories.js';
import { frequent, rankCats } from '../lib/finance.js';
import { buildTx, defaults, otherOf, usualPurpose } from '../lib/entry.js';
import { dayLabel, inWords, money, parseMoney, short, today } from '../lib/format.js';
import { Button, Dot, Keypad, MoneyInput, Segmented, Sheet, coarse, cx, useApp } from '../ui/kit.jsx';

export default function Entry({ initial, onClose, onDraft, onVoice }) {
  const { store, txs, goals, names, me, toast } = useApp();
  const editing = !!initial?.id;
  const [d, set] = useState(() => {
    const type = initial?.type || 'chi';
    return { amount: 0, note: '', cat: null, date: null, ...defaults(type, initial?.who || me), ...initial, type };
  });
  const [all, setAll] = useState(false);
  const [more, setMore] = useState(editing); // ai trả, chung/riêng, ngày, ghi chú
  const [error, setError] = useState('');
  // Bàn phím số chỉ hiện lúc nhập tiền. Có số tiền và danh mục rồi thì thu lại để thấy đủ các mục còn lại;
  // chạm vào số tiền để mở lại.
  const [pad, setPad] = useState(() => coarse() && !initial?.amount);
  const touched = useRef(editing || !!initial?.purpose);
  const amountRef = useRef(null);
  const up = (p) => { setError(''); set((x) => ({ ...x, ...p })); };

  useEffect(() => { onDraft?.(d); }, [d, onDraft]);
  useEffect(() => { if (!coarse()) amountRef.current?.focus(); }, []);

  const cats = useMemo(() => (d.type === 'thu' ? INCOME_CATS : rankCats(CATS, txs.filter((t) => t.type === 'chi' && !t.goalId))), [d.type, txs]);
  const quick = useMemo(() => (editing ? [] : frequent(txs, me)), [txs, me, editing]);
  const shown = useMemo(() => {
    const top = cats.slice(0, 7);
    const sel = cats.find((c) => c.id === d.cat);
    return sel && !top.includes(sel) ? [sel, ...top.slice(0, 6)] : top;
  }, [cats, d.cat]);

  const setType = (type) => {
    touched.current = false;
    up({ type, cat: null, goalId: undefined, ...defaults(type, d.who) });
    setAll(false);
  };
  const key = (k) => set((x) => {
    setError('');
    const s = String(x.amount || '');
    return { ...x, amount: k === 'del' ? Number(s.slice(0, -1) || 0) : parseMoney(s + k) };
  });

  const guess = (who, cat) => (d.type === 'chi' && cat && !touched.current ? { purpose: usualPurpose(txs, who, cat) } : {});
  const setWho = (who) => up({ who, wallet: who, ...(d.type === 'chuyen' ? { toWallet: otherOf(who) } : guess(who, d.cat)) });
  const pick = (cat) => { up({ cat, ...guess(d.who, cat) }); if (d.amount) setPad(false); };

  const save = () => {
    if (!d.amount) return setError('Bạn chưa nhập số tiền.');
    if (d.type !== 'chuyen' && !d.cat) return setError('Bạn chưa chọn danh mục.');
    const t = buildTx(d);
    const before = editing ? store.get().tx[t.id] : null;
    store.put('tx', t);
    toast(`${editing ? 'Đã sửa' : 'Đã lưu'}: ${catOf(t).name} ${short(t.amount)}`, () => (before ? store.put('tx', before) : store.remove('tx', t.id)));
    onClose(t);
  };

  const people = [{ id: 'chong', name: names.chong, dot: 'chong' }, { id: 'vo', name: names.vo, dot: 'vo' }];
  const isSaving = d.type === 'chi' && CATS.find((c) => c.id === d.cat)?.group === SAVING;
  const withdraw = d.cat === WITHDRAW;

  return (
    <Sheet
      title={editing ? 'Sửa giao dịch' : 'Thêm giao dịch'}
      onClose={() => onClose(null)}
      head={withdraw ? <h2 className="text-lg font-semibold">Rút từ mục tiêu</h2> : (
        <div className="flex-1"><Segmented label="Loại giao dịch" value={d.type} onChange={setType} options={[{ id: 'chi', name: 'Chi' }, { id: 'thu', name: 'Thu' }, { id: 'chuyen', name: 'Đưa tiền' }]} /></div>
      )}
      footer={
        <>
          {pad && <Keypad onKey={key} className="mb-2" />}
          <p role="alert" className={cx('text-center text-sm font-medium text-badtext', error && 'mb-2')}>{error}</p>
          <Button className="w-full" onClick={save}>{editing ? 'Lưu thay đổi' : { chi: 'Lưu khoản chi', thu: 'Lưu khoản thu', chuyen: 'Lưu khoản đưa tiền' }[d.type]}</Button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <button type="submit" hidden />
        <div className="flex items-baseline justify-center gap-1.5">
          <MoneyInput
            id="so-tien" inputRef={amountRef} aria-label="Số tiền" value={d.amount} onChange={(amount) => up({ amount })}
            inputMode={coarse() ? 'none' : 'numeric'} onFocus={() => setPad(coarse())} onClick={() => setPad(coarse())}
            style={{ width: `${Math.max(1, money(d.amount).length) + 0.3}ch` }}
            className="max-w-full bg-transparent text-center text-[40px] font-bold leading-[46px] outline-none placeholder:text-line"
          />
          <span className="text-2xl font-semibold text-sub">₫</span>
        </div>
        <div className="-mx-4 mb-1 h-12">
          {!d.amount && !editing && !withdraw && (onVoice || (quick.length > 0 && d.type === 'chi')) ? (
            <div className="flex h-full items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {onVoice && <button type="button" onClick={onVoice} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-onbrand"><Mic size={17} />Nói</button>}
              {d.type === 'chi' && quick.map((t) => (
                <button key={t.id} type="button" onClick={() => { touched.current = true; up({ amount: t.amount, cat: t.cat, wallet: t.wallet, who: t.who, purpose: t.purpose, note: t.note }); setPad(false); }}
                  className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-sm">
                  <Repeat size={14} className="text-sub" />{t.note || catOf(t).name} <b className="num font-semibold">{short(t.amount)}</b>
                </button>
              ))}
            </div>
          ) : <p className="px-4 text-center text-sm leading-[48px] text-sub">{inWords(d.amount)}</p>}
        </div>

        {d.type !== 'chuyen' && !withdraw && (all ? (
          <div className="mb-4 space-y-3">
            {(d.type === 'thu' ? [{ id: 'x', name: 'Nguồn thu', list: INCOME_CATS }] : GROUPS.map((g) => ({ ...g, list: CATS.filter((c) => c.group === g.id) }))).map((g) => (
              <div key={g.id}>
                <h3 className="mb-1 text-sm font-medium text-sub">{g.name}</h3>
                <CatGrid cats={g.list} value={d.cat} onPick={(cat) => { pick(cat); setAll(false); }} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-2"><CatGrid cats={d.type === 'thu' ? INCOME_CATS : shown} value={d.cat} onPick={pick} more={d.type === 'chi' && (() => setAll(true))} /></div>
        ))}

        {d.type === 'chuyen' && (
          <Row label="Ai đưa cho ai"><Segmented small label="Ai đưa cho ai" value={d.who} onChange={setWho} options={[{ id: 'chong', name: `${names.chong} đưa ${names.vo}`, dot: 'chong' }, { id: 'vo', name: `${names.vo} đưa ${names.chong}`, dot: 'vo' }]} /></Row>
        )}
        {(isSaving || withdraw) && goals.length > 0 && (
          <Row label={withdraw ? 'Rút từ mục tiêu' : 'Góp vào mục tiêu'}>
            <select id="muc-tieu" value={d.goalId || ''} onChange={(e) => up({ goalId: e.target.value || undefined })} className="field">
              <option value="">{withdraw ? 'Chọn mục tiêu' : 'Không gắn mục tiêu'}</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Row>
        )}
        <button type="button" aria-expanded={more} aria-label="Sửa chi tiết" onClick={() => { setMore(!more); if (!more) setPad(false); }} className="flex min-h-11 w-full items-center gap-2 border-t border-line pt-1 text-left text-[15px]">
          <span className="flex flex-1 flex-wrap items-center gap-x-1.5">
            {d.type !== 'chuyen' && <><Dot who={d.who} /><span>{names[d.who]} {d.type === 'thu' ? 'nhận' : 'trả'}</span><span>· {d.purpose === 'rieng' ? 'Việc riêng' : 'Việc chung'}</span></>}
            <span>{d.type !== 'chuyen' && '· '}{dayLabel(d.date || today())}</span>
            {d.note && <span className="text-sub">· {d.note}</span>}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand">{more ? 'Thu gọn' : 'Sửa'}<ChevronDown size={17} className={cx('transition', more && 'rotate-180')} /></span>
        </button>
        {more && (
          <div className="pt-1">
            {d.type !== 'chuyen' && (
          <div className="grid grid-cols-2 gap-2">
            <Row label={d.type === 'thu' ? 'Ai nhận' : 'Ai trả tiền'}><Segmented small label="Ai chi hoặc thu" value={d.who} onChange={setWho} options={people} /></Row>
            <Row label="Mục đích"><Segmented small label="Mục đích" value={d.purpose} onChange={(purpose) => { touched.current = true; up({ purpose }); }} options={[{ id: 'chung', name: 'Chung' }, { id: 'rieng', name: 'Riêng' }]} /></Row>
          </div>
            )}
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input id="ghi-chu" aria-label="Ghi chú" placeholder="Ghi chú ngắn" maxLength={120} value={d.note} onFocus={() => setPad(false)} onBlur={() => setPad(coarse() && !d.amount)} onChange={(e) => up({ note: e.target.value })} className="field" />
          <input id="ngay" type="date" aria-label="Ngày" value={d.date || today()} max="2100-12-31" onChange={(e) => up({ date: e.target.value || null })} className="field w-[9.2em]" />
        </div>
          </div>
        )}
      </form>
    </Sheet>
  );
}

const Row = ({ label, children }) => <div className="mb-2.5"><span className="mb-0.5 block text-sm font-medium text-sub">{label}</span>{children}</div>;

function CatGrid({ cats, value, onPick, more }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {cats.map(({ id, name, icon: Icon }) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)} className="flex flex-col items-center gap-1 rounded-xl py-1 text-center text-xs leading-tight">
          <span className={cx('grid size-11 place-items-center rounded-full transition', value === id ? 'bg-brand text-onbrand' : 'bg-tint text-ink')}><Icon size={21} /></span>
          <span className={value === id ? 'font-semibold' : ''}>{name}</span>
        </button>
      ))}
      {more && (
        <button type="button" onClick={more} className="flex flex-col items-center gap-1 rounded-xl py-1 text-xs leading-tight">
          <span className="grid size-11 place-items-center rounded-full border border-line"><LayoutGrid size={20} /></span>Tất cả
        </button>
      )}
    </div>
  );
}
