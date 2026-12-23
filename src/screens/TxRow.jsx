import { Pencil, Trash2 } from 'lucide-react';
import { catOf, walletName } from '../lib/categories.js';
import { dmy, money } from '../lib/format.js';
import { Dot, IconButton, cx, useApp } from '../ui/kit.jsx';

export default function TxRow({ t, compact, plain }) {
  const { names, openEntry, removeTx } = useApp();
  const c = catOf(t);
  const Icon = c.icon;
  const sign = t.type === 'thu' ? '+' : t.type === 'chi' ? '−' : '';
  const where = t.type === 'chuyen' ? `đưa ${names[t.toWallet]}` : t.wallet !== t.who ? walletName(t.wallet, names) : '';
  return (
    <div className="flex items-center rounded-xl hover:bg-tint/50">
      <button type="button" onClick={() => openEntry(t)} className="flex flex-1 items-center gap-3 px-2 py-2 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint"><Icon size={19} /></span>
        <span className="flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="line-clamp-2 text-[15px] font-medium leading-snug">{t.note || c.name}</span>
            <span className={cx('num shrink-0 text-[15px] font-semibold', t.type === 'thu' && 'text-oktext', t.type === 'chuyen' && 'text-sub')}>{sign}{money(t.amount)}</span>
          </span>
          <span className="flex flex-wrap items-center gap-x-1.5 whitespace-nowrap text-xs text-sub">
            {compact && <span className="num">{dmy(t.date).slice(0, 5)}</span>}
            <span className="inline-flex items-center gap-1"><Dot who={t.who} />{names[t.who]}</span>
            {where && <span>· {where}</span>}
            {t.type !== 'chuyen' && <span>· {t.purpose === 'rieng' ? 'Việc riêng' : 'Việc chung'}</span>}
          </span>
        </span>
      </button>
      {!compact && !plain && (
        <span className="flex shrink-0 text-sub">
          <IconButton label={`Sửa ${t.note || c.name}`} onClick={() => openEntry(t)} className="max-sm:hidden"><Pencil size={17} /></IconButton>
          <IconButton label={`Xóa ${t.note || c.name}`} onClick={() => removeTx(t)} className="max-sm:w-9"><Trash2 size={17} /></IconButton>
        </span>
      )}
    </div>
  );
}
