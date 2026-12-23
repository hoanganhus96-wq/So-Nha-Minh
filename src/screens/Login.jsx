import { useState } from 'react';
import { Button, Field, cx } from '../ui/kit.jsx';

const ERR = {
  'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng.',
  'auth/wrong-password': 'Email hoặc mật khẩu chưa đúng.',
  'auth/user-not-found': 'Email hoặc mật khẩu chưa đúng.',
  'auth/invalid-email': 'Email chưa đúng dạng.',
  'auth/too-many-requests': 'Thử sai nhiều lần quá. Đợi vài phút rồi thử lại.',
  'auth/network-request-failed': 'Không có mạng. Kiểm tra kết nối rồi thử lại.',
  'auth/operation-not-allowed': 'Cách đăng nhập này chưa được bật trong Firebase Authentication.',
  'auth/unauthorized-domain': 'Địa chỉ web này chưa có trong Authentication, mục Settings, Authorized domains.',
  'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập Google. Hãy dùng email và mật khẩu.',
};

export default function Login({ fb, onLocal }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (f) => {
    setBusy(true);
    setError('');
    try { await f(); } catch (e) {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e?.code)) setError(ERR[e?.code] || `Chưa đăng nhập được (${e?.code || 'lỗi lạ'}).`);
      setBusy(false);
    }
  };
  return (
    <main className="flex min-h-dvh flex-col justify-end bg-hero pt-[max(24px,env(safe-area-inset-top))] text-white sm:items-center sm:justify-center sm:p-6">
      <div className="px-6 pb-8 pt-10 sm:w-full sm:max-w-[420px]">
        <h1 className="text-4xl font-bold leading-tight">Sổ Nhà Mình</h1>
        <p className="mt-2 text-herosub">Sổ thu chi chung của hai vợ chồng. Đăng nhập bằng tài khoản đã tạo trong Firebase.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); run(() => fb.loginEmail(email, password)); }} className="space-y-3 rounded-t-3xl bg-card p-6 pb-[max(24px,env(safe-area-inset-bottom))] text-ink sm:w-full sm:max-w-[420px] sm:rounded-3xl">
        <Field label="Email"><input className="field" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Mật khẩu"><input className="field" type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <p role="alert" className={cx('text-sm font-medium text-badtext', !error && 'hidden')}>{error}</p>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
        <Button kind="line" className="w-full" disabled={busy} onClick={() => run(fb.loginGoogle)}>Đăng nhập bằng Google</Button>
        <button type="button" onClick={onLocal} className="min-h-11 w-full text-sm text-sub underline underline-offset-4">Xem thử với dữ liệu mẫu</button>
      </form>
    </main>
  );
}
