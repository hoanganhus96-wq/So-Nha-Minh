// Các mảnh giao diện dùng lại ở mọi màn hình.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, Check, Copy, ChevronLeft, ChevronRight, Delete } from 'lucide-react';
import { money, monthLabel, monthOf, parseMoney, shiftMonth, today } from '../lib/format.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
export const cx = (...a) => a.filter(Boolean).join(' ');
export const coarse = () => matchMedia('(pointer: coarse)').matches;

export function Button({ kind = 'main', className, ...p }) {
  const k = {
    main: 'bg-brand text-onbrand disabled:opacity-40',
    soft: 'bg-tint text-ink disabled:opacity-40',
    line: 'border border-line bg-card text-ink disabled:opacity-40',
    bad: 'bg-badbg text-badtext disabled:opacity-40',
  }[kind];
  return <button type="button" {...p} className={cx('inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition active:scale-[.98]', k, className)} />;
}

export const IconButton = ({ label, className, ...p }) => (
  <button type="button" aria-label={label} title={label} {...p} className={cx('grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-tint', className)} />
);

export const Card = ({ className, ...p }) => <section {...p} className={cx('rounded-2xl bg-card p-4 sm:p-5', className)} />;

export const CardHead = ({ title, children }) => (
  <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
    <h2 className="text-lg font-semibold leading-tight">{title}</h2>
    {children}
  </div>
);

export function Sheet({ title, onClose, children, footer, head, tall }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    const cancel = (e) => { e.preventDefault(); close.current(); };
    d.addEventListener('cancel', cancel);
    return () => { d.removeEventListener('cancel', cancel); d.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onMouseDown={(e) => { e.stopPropagation(); if (e.target === ref.current) onClose(); }}
      className={cx('m-0 mt-auto flex max-h-[96dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl bg-card p-0 text-ink sm:m-auto sm:max-h-[90dvh] sm:max-w-[480px] sm:rounded-3xl', tall && 'h-[96dvh] sm:h-fit')}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 pl-4 pr-2 pt-2">
        {head || <h2 className="text-lg font-semibold">{title}</h2>}
        <IconButton label="Đóng" onClick={onClose}><X size={22} /></IconButton>
      </div>
      {/* flex-initial, không dùng flex-1: trên iPhone (WebKit) flex-1 trong dialog cao tự động sẽ co về 0 */}
      <div className="min-h-0 flex-initial overflow-y-auto overscroll-contain px-4 pb-3 pt-2">{children}</div>
      {footer && <div className="shrink-0 border-t border-line px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
    </dialog>
  );
}

/** Nhóm nút chọn một. options: [{ id, name, dot }] */
export function Segmented({ label, value, onChange, options, small }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-tint p-1">
      {options.map((o) => (
        <button
          key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cx('flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-1.5 leading-tight transition', small ? 'text-sm' : 'text-[15px]', value === o.id ? 'bg-card font-semibold text-ink shadow-sm' : 'text-sub')}
        >
          {o.dot && <Dot who={o.dot} />}
          <span className="truncate">{o.name}</span>
        </button>
      ))}
    </div>
  );
}

export const Dot = ({ who }) => <span aria-hidden="true" className={cx('size-2.5 shrink-0 rounded-full', { chong: 'bg-chong', vo: 'bg-vo', chung: 'bg-brand', thu: 'bg-brand', chi: 'bg-brand2' }[who])} />;

export const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium text-sub">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-sub">{hint}</span>}
  </label>
);

/** Ô nhập tiền: tự thêm dấu phẩy, giữ đúng vị trí con trỏ, gõ tắt được 50k hoặc 2tr. */
export function MoneyInput({ value, onChange, className = 'field', inputRef, ...p }) {
  const own = useRef(null);
  const ref = inputRef || own;
  const right = useRef(null);
  useLayoutEffect(() => {
    if (right.current === null || document.activeElement !== ref.current) return;
    let i = ref.current.value.length;
    for (let left = right.current; i > 0 && left > 0; i--) if (/\d/.test(ref.current.value[i - 1])) left--;
    ref.current.setSelectionRange(i, i);
    right.current = null;
  }, [value, ref]);
  return (
    <input
      ref={ref} inputMode="numeric" autoComplete="off" placeholder="0" {...p}
      value={value ? money(value) : ''} className={cx('num', className)}
      onChange={(e) => {
        const { value: text, selectionStart } = e.target;
        right.current = /[a-z]/i.test(text) ? 0 : (text.slice(selectionStart).match(/\d/g) || []).length;
        onChange(parseMoney(text));
      }}
    />
  );
}

export function Keypad({ onKey, triple = true, className }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', triple ? '000' : '', '0', 'del'];
  return (
    <div className={cx('grid grid-cols-3 gap-1.5', className)}>
      {keys.map((k) => k === '' ? <span key="x" /> : (
        <button key={k} type="button" aria-label={k === 'del' ? 'Xóa một số' : k} onPointerDown={(e) => { e.preventDefault(); onKey(k); }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey(k); } }}
          className="num grid h-10 select-none place-items-center rounded-xl bg-tint text-xl font-medium active:bg-line">
          {k === 'del' ? <Delete size={22} /> : k}
        </button>
      ))}
    </div>
  );
}

export function MonthPicker({ month, onChange, light }) {
  const now = monthOf(today());
  return (
    <div className="flex items-center">
      <IconButton label="Tháng trước" onClick={() => onChange(shiftMonth(month, -1))} className={light && 'hover:bg-herotint'}><ChevronLeft size={22} /></IconButton>
      <span className="min-w-[8.5em] text-center font-semibold">{monthLabel(month)}</span>
      <IconButton label="Tháng sau" disabled={month >= now} onClick={() => onChange(shiftMonth(month, 1))} className={cx('disabled:opacity-30', light && 'hover:bg-herotint')}><ChevronRight size={22} /></IconButton>
    </div>
  );
}

export function CopyButton({ text, children, kind = 'soft', className }) {
  const [state, set] = useState('');
  const [manual, setManual] = useState(null);
  const copy = async () => {
    const t = typeof text === 'function' ? text() : text;
    try { await navigator.clipboard.writeText(t); set('ok'); setTimeout(set, 2000, ''); }
    catch { setManual(t); }
  };
  return (
    <>
      <Button kind={kind} className={className} onClick={copy}>{state ? <Check size={18} /> : <Copy size={18} />}{state ? 'Đã chép' : children}</Button>
      {manual !== null && (
        <Sheet title="Chép thủ công" onClose={() => setManual(null)}>
          <p className="mb-2 text-sm text-sub">Trình duyệt chặn chép tự động. Chạm vào ô, chọn tất cả rồi chép.</p>
          <textarea readOnly value={manual} onFocus={(e) => e.target.select()} className="field h-64 py-2 text-sm" />
        </Sheet>
      )}
    </>
  );
}

export const Note = ({ className, ...p }) => <p {...p} className={cx('text-sm text-sub', className)} />;
