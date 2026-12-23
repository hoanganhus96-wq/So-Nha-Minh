// Nói (hoặc gõ) một câu, app tự tách thành giao dịch để xem lại rồi lưu.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Mic, Square, ChevronRight, CircleQuestionMark } from 'lucide-react';
import { catOf, walletName } from '../lib/categories.js';
import { buildTx } from '../lib/entry.js';
import { dayLabel, money, short } from '../lib/format.js';
import { listen } from '../lib/listen.js';
import { parseSpoken } from '../lib/voice.js';
import { Button, Dot, Note, Sheet, coarse, cx, useApp } from '../ui/kit.jsx';
import Entry from './Entry.jsx';

const EXAMPLES = ['Đi chợ 150 nghìn', 'Hôm qua cà phê ba lăm nghìn việc riêng', 'Tiền điện 1 triệu 2, internet 265 nghìn', 'Góp tiết kiệm 3 triệu', 'Nhận lương 18 triệu rưỡi'];

export default function Voice({ initial = '', onClose, onText }) {
  const { store, txs, goals, names, me, toast } = useApp();
  const mic = useSyncExternalStore(listen.subscribe, listen.get);
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState([]); // các khoản đã mở ra sửa và lưu riêng
  const [editing, setEditing] = useState(null);
  const base = useRef(initial);
  const box = useRef(null);
  const busy = mic.status !== 'idle';

  const change = (v) => { setText(v); setSaved([]); };
  useEffect(() => { onText?.(text); }, [text, onText]);
  // Nói thêm lần nữa thì nối vào câu đang có
  useEffect(() => { if (mic.heard) change((base.current ? base.current.replace(/[\s,;.]+$/, '') + ', ' : '') + mic.heard); }, [mic.heard]);
  // Không có micro trong app: đưa con trỏ vào ô chữ để bàn phím (có nút micro) hiện ra
  useEffect(() => { if (!listen.get().can) box.current?.focus(); return () => listen.stop(); }, []);

  const items = useMemo(() => parseSpoken(text, { me, names, txs, goals }), [text, me, names, txs, goals]);
  const left = items.map((x, i) => ({ x, i })).filter(({ i }) => !saved.includes(i));
  const unknown = left.find(({ x }) => !x.cat);

  const talk = () => { if (busy) return listen.stop(); base.current = text.trim(); listen.start(); };
  const save = () => {
    if (unknown) return setEditing(unknown.i);
    const now = Date.now();
    const list = left.map(({ x }, k) => buildTx({ ...x, createdAt: now + k }));
    list.forEach((t) => store.put('tx', t));
    toast(list.length > 1 ? `Đã lưu ${list.length} khoản` : `Đã lưu: ${catOf(list[0]).name} ${short(list[0].amount)}`, () => list.forEach((t) => store.remove('tx', t.id)));
    onClose(list[0]);
  };

  return (
    <Sheet title="Nói khoản thu chi" tall onClose={() => onClose(null)}>
      <textarea
        id="cau-noi" ref={box} rows={2} aria-label="Câu nói" value={text} maxLength={500} enterKeyHint="done"
        placeholder={mic.can ? 'Lời bạn nói sẽ hiện ở đây' : 'Ví dụ: đi chợ 150 nghìn'}
        onChange={(e) => { base.current = e.target.value; change(e.target.value); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (left.length && !busy) save(); } }}
        className="field h-auto resize-none py-2.5 text-lg leading-snug"
      />

      {mic.can ? (
        <div className="my-3 flex items-center gap-4">
          <span className="relative grid size-16 shrink-0 place-items-center">
            {mic.status === 'listening' && <span aria-hidden="true" className="absolute inset-0 rounded-full bg-brand2 opacity-60 motion-safe:animate-ping" />}
            <button type="button" onClick={talk} aria-label={busy ? 'Dừng nghe' : 'Bắt đầu nói'} className="relative grid size-16 place-items-center rounded-full bg-brand text-onbrand active:scale-95">{busy ? <Square size={22} fill="currentColor" /> : <Mic size={28} />}</button>
          </span>
          <p role="status" className="text-[15px]">{{ starting: 'Đang mở micro…', listening: 'Đang nghe, bạn nói đi' }[mic.status] || mic.error || (text ? 'Bấm micro để nói thêm khoản khác' : 'Bấm micro rồi nói')}</p>
        </div>
      ) : (
        <p className="my-3 flex items-center gap-2 text-[15px]"><Mic size={20} className="shrink-0 text-brand" /><span>{coarse() ? <>Bấm nút <b className="font-semibold">micro trên bàn phím</b> rồi nói.</> : 'Gõ một câu như bạn vẫn nói.'}</span></p>
      )}

      {left.length > 0 ? (
        <>
          <ul className="mb-3 space-y-2">{left.map(({ x, i }) => <Item key={i} x={x} onOpen={() => setEditing(i)} />)}</ul>
          <Button className="w-full" disabled={busy} onClick={save}>{unknown ? 'Chọn danh mục' : left.length > 1 ? `Lưu ${left.length} khoản` : `Lưu ${short(left[0].x.amount)}`}</Button>
          <Note className="mt-2 text-center">Chạm vào từng khoản để sửa trước khi lưu.</Note>
        </>
      ) : text.trim() && !busy ? (
        <Note className="rounded-xl bg-warnbg p-3 text-warntext">Chưa thấy số tiền trong câu. Bạn nói thêm số tiền nhé, ví dụ “150 nghìn”.</Note>
      ) : !busy && (
        <div>
          <p className="mb-2 text-sm text-sub">Bạn có thể nói như sau, chạm để thử:</p>
          <div className="flex flex-wrap gap-2">{EXAMPLES.map((s) => <button key={s} type="button" onClick={() => { base.current = s; change(s); box.current?.blur(); }} className="min-h-11 rounded-full border border-line px-4 text-left text-[15px]">{s}</button>)}</div>
        </div>
      )}

      {!mic.can && coarse() && (
        <details className="mt-4 text-[15px]">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium"><CircleQuestionMark size={18} className="text-sub" />Không thấy micro trên bàn phím?</summary>
          <p className="pb-2 text-sub">iPhone: vào Cài đặt, Cài đặt chung, Bàn phím, bật <b className="font-semibold">Đọc chính tả</b>, rồi thêm bàn phím Tiếng Việt nếu chưa có. Android: dùng Gboard và bật nhập liệu bằng giọng nói.</p>
        </details>
      )}

      {editing !== null && items[editing] && (
        <Entry initial={{ ...items[editing] }} onClose={(t) => {
          setEditing(null);
          if (!t) return;
          if (left.length <= 1) onClose(t);
          else setSaved((s) => [...s, editing]);
        }} />
      )}
    </Sheet>
  );
}

function Item({ x, onOpen }) {
  const { names } = useApp();
  const c = x.cat ? catOf(x) : null;
  const Icon = c?.icon || CircleQuestionMark;
  const where = x.type === 'chuyen' ? `đưa ${names[x.toWallet]}` : x.wallet !== x.who ? walletName(x.wallet, names) : '';
  return (
    <li>
      <button type="button" onClick={onOpen} className={cx('flex w-full items-center gap-3 rounded-2xl border p-3 text-left', c ? 'border-line' : 'border-warn')}>
        <span className={cx('grid size-11 shrink-0 place-items-center rounded-full', c ? 'bg-brand text-onbrand' : 'bg-warnbg text-warntext')}><Icon size={21} /></span>
        <span className="flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-semibold leading-snug">{c ? c.name : 'Chưa rõ danh mục'}</span>
            <span className={cx('num shrink-0 text-lg font-bold', x.type === 'thu' && 'text-oktext')}>{{ chi: '−', thu: '+', chuyen: '' }[x.type]}{money(x.amount)}</span>
          </span>
          {x.note && x.note !== c?.name && <span className="block text-sm leading-snug">{x.note}</span>}
          <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-sub"><span className="inline-flex items-center gap-1"><Dot who={x.who} />{names[x.who]}</span>{where && <span>· {where}</span>}{x.type !== 'chuyen' && <span>· {x.purpose === 'rieng' ? 'Việc riêng' : 'Việc chung'}</span>}<span>· {x.date ? dayLabel(x.date) : 'Hôm nay'}</span></span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-sub" />
      </button>
    </li>
  );
}
