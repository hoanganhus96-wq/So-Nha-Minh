import { useCallback, useEffect, useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { checkPin, pinLength, waitSeconds } from '../lib/pin.js';
import { Button, Keypad, Note, Sheet, cx } from '../ui/kit.jsx';

export default function Lock({ online, claude, onUnlock, onForgot }) {
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const [wait, setWait] = useState(waitSeconds);
  const [forgot, setForgot] = useState(false);
  const len = pinLength();

  useEffect(() => {
    if (!wait) return;
    const t = setInterval(() => setWait(waitSeconds()), 500);
    return () => clearInterval(t);
  }, [wait]);

  const key = useCallback((k) => {
    if (waitSeconds()) return;
    setBad(false);
    setPin((p) => (k === 'del' ? p.slice(0, -1) : (p + k).slice(0, len)));
  }, [len]);

  useEffect(() => {
    if (pin.length < len) return;
    let live = true;
    checkPin(pin).then((ok) => {
      if (!live) return;
      if (ok) return onUnlock();
      setBad(true);
      setPin('');
      setWait(waitSeconds());
    });
    return () => { live = false; };
  }, [pin, len, onUnlock]);

  useEffect(() => {
    const h = (e) => { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del'); };
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, [key]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-hero px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] text-white">
      <LockKeyhole size={34} className="mb-3 text-herosub" />
      <h1 className="text-2xl font-bold">Sổ Nhà Mình</h1>
      <p role="status" className="mt-1 h-6 text-herosub">{wait ? `Sai nhiều lần, thử lại sau ${wait} giây` : bad ? 'Mã PIN chưa đúng' : 'Nhập mã PIN để mở'}</p>
      <div className={cx('my-7 flex gap-4', bad && 'shake')} aria-label={`Đã nhập ${pin.length} trên ${len} số`}>
        {Array.from({ length: len }, (_, i) => <span key={i} className={cx('size-4 rounded-full border-2 border-herosub', i < pin.length && 'border-white bg-white')} />)}
      </div>
      <Keypad triple={false} onKey={key} className={cx('w-full max-w-[300px] gap-3 [&>button]:h-15 [&>button]:bg-herotint [&>button]:text-2xl', wait > 0 && 'opacity-40')} />
      <button type="button" onClick={() => setForgot(true)} className="mt-6 min-h-11 px-4 text-herosub underline underline-offset-4">Quên mã PIN</button>
      {forgot && (
        <Sheet title="Quên mã PIN" onClose={() => setForgot(false)} footer={<Button kind="bad" className="w-full" onClick={onForgot}>{online ? (claude ? 'Bỏ mã PIN' : 'Đăng xuất và đặt lại PIN') : 'Xóa dữ liệu trên máy này'}</Button>}>
          <p>{online && claude
            ? 'Mã PIN trên máy này sẽ được bỏ. Sổ online nằm trong tài khoản Claude nên vẫn còn nguyên. Vì vậy hãy khóa cả điện thoại, đừng chỉ dựa vào PIN.'
            : online
            ? 'App sẽ đăng xuất khỏi máy này và bỏ mã PIN. Dữ liệu trên mạng vẫn còn nguyên, bạn chỉ cần đăng nhập lại.'
            : 'Dữ liệu đang nằm trên máy này nên cách duy nhất để vào lại là xóa sổ và làm lại từ đầu. Nếu có file sao lưu JSON, bạn nhập lại được ngay sau đó.'}</p>
          {!online && <Note className="mt-2">Thao tác này không hoàn tác được.</Note>}
        </Sheet>
      )}
    </main>
  );
}
