import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Cloud, Smartphone, Download, Upload, LockKeyhole, Share, SquarePlus, EllipsisVertical, LogOut } from 'lucide-react';
import { readBackup, saveFile, toJSON, inArtifact } from '../lib/export.js';
import { clearPin, hasPin, setPin } from '../lib/pin.js';
import { parseConfig, rulesText, saveConfig } from '../data/config.js';
import { walletName } from '../lib/categories.js';
import { today } from '../lib/format.js';
import { Button, Card, CardHead, CopyButton, Field, MoneyInput, Note, Segmented, Sheet, cx, useApp } from '../ui/kit.jsx';
import BudgetSheet from './Budget.jsx';
import FixedSheet from './Fixed.jsx';

export default function Settings() {
  const { names, me, prefs, setPrefs, store, toast, mode, setMode, config, user, logout, statusText, state, startReal, lockNow } = useApp();
  const [sheet, setSheet] = useState(null);
  const [pin, setPinOn] = useState(hasPin);
  const [backup, setBackup] = useState(null);
  const file = useRef(null);
  const close = () => { setSheet(null); setPinOn(hasPin()); };

  const exportJSON = async () => {
    try { await saveFile(`so-nha-minh-sao-luu-${today()}.json`, toJSON(state), 'application/json'); }
    catch (e) { if (e?.name !== 'AbortError') toast(e?.message === 'unavailable' ? 'Chế độ xem này không cho tải file' : 'Chưa lưu được file'); }
  };
  const pickFile = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { setBackup(readBackup(await f.text())); setSheet('import'); } catch { toast('File này không phải bản sao lưu của Sổ Nhà Mình'); }
  };

  return (
    <div className="mx-auto grid max-w-[1080px] gap-4 px-4 py-4 lg:grid-cols-2 lg:items-start lg:px-8 lg:py-6">
      <div className="space-y-4">
        <Card>
          <CardHead title="Vợ chồng mình" />
          <Field label="Máy này của ai?"><Segmented label="Máy này của ai" value={me} onChange={(v) => setPrefs({ me: v })} options={[{ id: 'chong', name: names.chong, dot: 'chong' }, { id: 'vo', name: names.vo, dot: 'vo' }]} /></Field>
          <Note className="mb-2 mt-1">Khoản mới sẽ tự ghi tên người này.</Note>
          <Item onClick={() => setSheet('names')}>Tên gọi và số dư ban đầu</Item>
          <Item onClick={() => setSheet('budget')}>Mục ngân sách và danh mục</Item>
          <Item onClick={() => setSheet('fixed')}>Khoản cố định hằng tháng</Item>
        </Card>

        <Card>
          <CardHead title="Nơi lưu dữ liệu" />
          <Segmented label="Nơi lưu dữ liệu" value={mode} onChange={(v) => (v === 'online' && !config ? setSheet('online') : setMode(v))} options={[{ id: 'local', name: 'Trên máy này' }, { id: 'online', name: 'Đồng bộ online' }]} />
          <p className="mt-3 flex items-start gap-2 text-[15px]">{mode === 'online' ? <Cloud size={20} className="mt-0.5 shrink-0" /> : <Smartphone size={20} className="mt-0.5 shrink-0" />}
            <span>{mode === 'online' ? <>{statusText}{user?.email && <> · {user.email}</>}. Hai máy thấy thay đổi của nhau ngay.</> : 'Chỉ máy này xem được. Muốn hai vợ chồng dùng chung, hãy bật đồng bộ online.'}</span></p>
          <div className="mt-2">
            {inArtifact && <div className="mb-2 empty:hidden"><claude-share /></div>}
            {inArtifact && <Item onClick={() => setSheet('invite')}>Mời vợ hoặc chồng dùng chung sổ</Item>}
            <Item onClick={() => setSheet('online')}>{inArtifact ? 'Cách khác: cài bản riêng với Firebase' : 'Hướng dẫn kết nối Firebase miễn phí'}</Item>
            {mode === 'online' && user && <Item icon={LogOut} onClick={() => setSheet('logout')}>Đăng xuất khỏi máy này</Item>}
          </div>
        </Card>

        <Card>
          <CardHead title="Sao lưu" />
          <div className="grid grid-cols-2 gap-2">
            <Button kind="soft" onClick={exportJSON}><Download size={18} />Xuất JSON</Button>
            <Button kind="soft" onClick={() => file.current.click()}><Upload size={18} />Nhập JSON</Button>
          </div>
          <input ref={file} id="nhap-json" type="file" accept=".json,application/json" hidden onChange={pickFile} />
          <Note className="mt-2">File JSON chứa đủ giao dịch, mục tiêu và ngân sách. Nên xuất mỗi tháng một lần.</Note>
          {mode === 'local' && <div className="mt-1"><Item onClick={startReal}>{state.settings.sample ? 'Bỏ dữ liệu mẫu, bắt đầu dùng thật' : 'Xóa sổ, làm lại từ đầu'}</Item></div>}
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHead title="Khóa mã PIN" />
          <p className="mb-3 text-[15px]">{pin ? 'Máy này đang khóa bằng mã PIN.' : 'Chưa đặt mã PIN. Ai mở máy này cũng xem được sổ.'}</p>
          {pin && (
            <Field label="Tự khóa khi rời app">
              <select id="tu-khoa" className="field" value={prefs.lockAfter} onChange={(e) => setPrefs({ lockAfter: Number(e.target.value) })}>
                <option value={0}>Ngay lập tức</option><option value={60}>Sau 1 phút</option><option value={300}>Sau 5 phút</option>
              </select>
            </Field>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button kind={pin ? 'soft' : 'main'} onClick={() => setSheet('pin')}>{pin ? 'Đổi mã PIN' : 'Đặt mã PIN'}</Button>
            {pin && <Button kind="soft" onClick={lockNow}><LockKeyhole size={17} />Khóa ngay</Button>}
            {pin && <Button kind="soft" onClick={() => { clearPin(); setPinOn(false); toast('Đã tắt mã PIN'); }}>Tắt</Button>}
          </div>
        </Card>
        <Install />
      </div>

      {sheet === 'names' && <NamesSheet onClose={close} />}
      {sheet === 'fixed' && <FixedSheet onClose={close} />}
      {sheet === 'budget' && <BudgetSheet onClose={close} />}
      {sheet === 'pin' && <PinSheet onClose={close} />}
      {sheet === 'online' && <OnlineSheet onClose={close} />}
      {sheet === 'invite' && (
        <Sheet title="Hai vợ chồng cùng dùng" onClose={close}>
          <ol className="list-decimal space-y-3 pl-5 text-[15px]">
            <li>Trong thẻ “Nơi lưu dữ liệu”, bấm nút <B>Share</B> (Chia sẻ). Không thấy nút thì mở trang này trên claude.ai bằng máy tính.</li>
            <li>Nhập email tài khoản Claude của người kia, chọn quyền <B>Người chỉnh sửa</B> (Editor). Quyền xem thì không mở được sổ.</li>
            <li>Người kia mở link bằng tài khoản đó, vào Cài đặt, chọn “Máy này của ai”.</li>
          </ol>
          <p className="mt-4 text-[15px]">Nếu không thấy quyền chỉnh sửa, hai máy có thể đăng nhập cùng một tài khoản Claude và mở trang này.</p>
          <Note className="mt-3">Không cần bật chia sẻ công khai. Chỉ mời đúng email của người kia.</Note>
        </Sheet>
      )}
      {sheet === 'logout' && (
        <Sheet title="Đăng xuất" onClose={close} footer={<Button kind="bad" className="w-full" onClick={logout}>Đăng xuất</Button>}>
          <p>Bản sao dữ liệu và mã PIN trên máy này sẽ được xóa. Dữ liệu trên mạng vẫn còn nguyên.</p>
        </Sheet>
      )}
      {sheet === 'import' && (
        <Sheet title="Nhập bản sao lưu" onClose={close}>
          <p className="mb-4">File có <b>{Object.keys(backup.tx).length}</b> giao dịch và <b>{Object.keys(backup.goals).length}</b> mục tiêu. Sổ hiện tại có {Object.keys(state.tx).length} giao dịch.</p>
          <div className="space-y-2">
            <Button className="w-full" onClick={() => { store.load(backup, 'merge'); toast('Đã gộp bản sao lưu'); close(); }}>Gộp vào sổ hiện tại</Button>
            <Button kind="bad" className="w-full" onClick={() => { const before = state; store.load(backup, 'replace'); toast('Đã thay bằng bản sao lưu', () => store.load(before, 'replace')); close(); }}>Thay toàn bộ sổ{mode === 'online' ? ' trên cả hai máy' : ''}</Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

const Item = ({ children, onClick, icon: Icon = ChevronRight }) => (
  <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center justify-between gap-3 border-t border-line py-2 text-left text-[15px] font-medium first:border-0">{children}<Icon size={19} className="shrink-0 text-sub" /></button>
);

/** Tên gọi + số dư. fresh = bắt đầu sổ mới. */
export function NamesSheet({ onClose, fresh }) {
  const { settings, store, me, setPrefs, toast, mode } = useApp();
  const [names, setNames] = useState(settings.names);
  const [who, setWho] = useState(me);
  const [opening, setOpening] = useState(fresh ? { chong: 0, vo: 0 } : settings.opening);
  const nm = { chong: names.chong.trim() || 'Chồng', vo: names.vo.trim() || 'Vợ' };
  const save = () => {
    if (fresh && mode === 'local') store.reset();
    store.saveSettings({ names: nm, opening: { ...opening, chung: 0 }, sample: false, ready: true });
    setPrefs({ me: who });
    toast(fresh ? 'Sổ mới đã sẵn sàng' : 'Đã lưu');
    onClose();
  };
  return (
    <Sheet title={fresh ? 'Bắt đầu sổ mới' : 'Tên gọi và số dư ban đầu'} onClose={onClose} footer={<Button className="w-full" onClick={save}>{fresh ? 'Mở sổ' : 'Lưu'}</Button>}>
      {fresh && mode === 'local' && <p className="mb-3 rounded-xl bg-warnbg p-3 text-sm text-warntext">{settings.sample ? 'Dữ liệu mẫu sẽ được xóa.' : 'Toàn bộ giao dịch và mục tiêu trên máy này sẽ bị xóa, không hoàn tác được. Hãy xuất JSON trước nếu cần.'}</p>}
      <div className="grid grid-cols-2 gap-2">
        {['chong', 'vo'].map((w) => <Field key={w} label={`Tên gọi ${w === 'chong' ? 'chồng' : 'vợ'}`}><input id={`ten-${w}`} className="field" maxLength={14} value={names[w]} onChange={(e) => setNames({ ...names, [w]: e.target.value })} /></Field>)}
      </div>
      {fresh && <div className="mt-3"><Field label="Máy này của ai?"><Segmented label="Máy này của ai" value={who} onChange={setWho} options={[{ id: 'chong', name: nm.chong, dot: 'chong' }, { id: 'vo', name: nm.vo, dot: 'vo' }]} /></Field></div>}
      <p className="mb-2 mt-4 text-sm text-sub">{fresh ? 'Số tiền đang có trong từng ví lúc này:' : 'Số tiền có trong từng ví trước giao dịch đầu tiên:'}</p>
      <div className="space-y-3">{['chong', 'vo'].map((w) => <Field key={w} label={walletName(w, nm)}><MoneyInput id={`dau-${w}`} value={opening[w]} onChange={(v) => setOpening({ ...opening, [w]: v })} /></Field>)}</div>
    </Sheet>
  );
}

function PinSheet({ onClose }) {
  const { toast } = useApp();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const ok = /^\d{4,6}$/.test(a);
  const save = async () => {
    try { if (!(await setPin(a))) throw 0; toast('Đã đặt mã PIN'); onClose(); } catch { toast('Trình duyệt không cho lưu mã PIN'); onClose(); }
  };
  const box = { type: 'password', inputMode: 'numeric', autoComplete: 'off', maxLength: 6, className: 'field text-center text-2xl tracking-[.4em]' };
  return (
    <Sheet title="Đặt mã PIN" onClose={onClose} footer={<Button className="w-full" disabled={!ok || a !== b} onClick={save}>Lưu mã PIN</Button>}>
      <div className="space-y-3">
        <Field label="Mã PIN mới (4 đến 6 số)"><input {...box} id="pin-moi" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Nhập lại"><input {...box} id="pin-lai" value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ''))} /></Field>
        <p className={cx('text-sm', b.length >= a.length && ok && a !== b ? 'text-badtext' : 'text-sub')}>{b.length >= a.length && ok && a !== b ? 'Hai lần nhập chưa khớp.' : 'Mã PIN riêng cho từng máy, vợ và chồng có thể đặt khác nhau.'}</p>
      </div>
    </Sheet>
  );
}

const B = ({ children }) => <b className="font-semibold">{children}</b>;

function OnlineSheet({ onClose }) {
  const { setMode, setConfig, config, configFrom } = useApp();
  const [mails, setMails] = useState(['', '']);
  const [raw, setRaw] = useState('');
  const good = mails.map((m) => m.trim().toLowerCase()).filter((m) => /^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/.test(m));
  const parsed = parseConfig(raw);
  const steps = [
    ['Tạo dự án', <>Mở <a className="font-semibold text-brand underline" href="https://console.firebase.google.com" target="_blank" rel="noreferrer">console.firebase.google.com</a>, bấm <B>Create a project</B>, đặt tên bất kỳ, tắt Google Analytics. Gói Spark miễn phí, không cần thẻ.</>],
    ['Tạo 2 tài khoản đăng nhập', <>Vào <B>Authentication</B>, bấm <B>Get started</B>, chọn <B>Email/Password</B> và bật. Sang thẻ <B>Users</B>, bấm <B>Add user</B> hai lần cho chồng và vợ. Làm đủ hai tài khoản trước khi sang bước 4.</>],
    ['Tạo cơ sở dữ liệu', <>Vào <B>Firestore</B>, bấm <B>Create database</B>, chọn <B>Standard edition</B>, vị trí <B>asia-southeast1 (Singapore)</B>, chế độ <B>Production mode</B>.</>],
    ['Chỉ cho hai người vào', (
      <>
        <p className="mb-2">Điền đúng hai email vừa tạo, chép đoạn mã, dán đè vào thẻ <B>Rules</B> của Firestore rồi bấm <B>Publish</B>.</p>
        <div className="space-y-2">
          {[0, 1].map((i) => <input key={i} id={`email-${i}`} type="email" aria-label={i ? 'Email vợ' : 'Email chồng'} placeholder={i ? 'Email vợ' : 'Email chồng'} className="field" value={mails[i]} onChange={(e) => setMails(mails.map((m, j) => (j === i ? e.target.value : m)))} />)}
          {good.length === 2 ? (
            <><pre className="max-h-40 overflow-auto rounded-xl bg-tint p-3 text-xs">{rulesText(good)}</pre><CopyButton className="w-full" text={rulesText(good)}>Chép đoạn Rules</CopyButton></>
          ) : <Note>Đoạn mã hiện ra khi đủ hai email.</Note>}
        </div>
      </>
    )],
    ['Nối app với Firebase', (
      <>
        <p className="mb-2">Bấm bánh răng, <B>Project settings</B>, kéo xuống <B>Your apps</B>, chọn biểu tượng <B>{'</>'}</B>, đặt tên rồi chép đoạn <B>firebaseConfig</B> dán vào đây.</p>
        <textarea id="fb-config" aria-label="Đoạn firebaseConfig" className="field h-28 py-2 font-mono text-xs" spellCheck="false" placeholder={'const firebaseConfig = {\n  apiKey: "…",\n  projectId: "…"\n};'} value={raw} onChange={(e) => setRaw(e.target.value)} />
        {raw && !parsed && <p className="mt-1 text-sm text-badtext">Chưa đủ apiKey, authDomain, projectId và appId.</p>}
        {parsed && (
          <div className="mt-2 space-y-2">
            {inArtifact ? <Note>Bản xem trước trên Claude không được kết nối ra ngoài. Hãy chép cấu hình này vào file docs/config.json của bản cài thật.</Note> : <Button className="w-full" onClick={() => { saveConfig(parsed); setConfig(parsed); setMode('online'); onClose(); }}>Kết nối trên máy này</Button>}
            <CopyButton className="w-full" text={JSON.stringify({ firebase: parsed }, null, 2)}>Chép nội dung cho docs/config.json</CopyButton>
            <Note>Lưu vào docs/config.json thì cả hai máy tự kết nối, không ai phải dán lại.</Note>
          </div>
        )}
      </>
    )],
  ];
  return (
    <Sheet title="Đồng bộ online với Firebase" onClose={onClose}>
      {config && <p className="mb-3 rounded-xl bg-okbg p-3 text-sm text-oktext">Đã có cấu hình dự án {config.projectId}{configFrom === 'web' ? ' (từ config.json)' : ' (lưu trên máy này)'}.</p>}
      <ol className="space-y-5">
        {steps.map(([t, body], i) => (
          <li key={t} className="grid grid-cols-[auto_1fr] gap-x-3">
            <span className="grid size-8 place-items-center rounded-full bg-brand font-semibold text-onbrand">{i + 1}</span>
            <div><h3 className="mb-1 font-semibold leading-8">{t}</h3><div className="text-[15px] leading-relaxed">{body}</div></div>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}

function Install() {
  const { installEvent, clearInstall } = useApp();
  const ios = /iPhone|iPad/.test(navigator.userAgent);
  const [os, setOs] = useState(ios ? 'ios' : 'android');
  const [done, setDone] = useState(false);
  useEffect(() => { setDone(!inArtifact && (matchMedia('(display-mode: standalone)').matches || !!navigator.standalone)); }, []);
  const steps = os === 'ios'
    ? [[null, <>Mở link app bằng <B>Safari</B>.</>], [Share, <>Bấm nút <B>Chia sẻ</B> ở thanh dưới.</>], [SquarePlus, <>Chọn <B>Thêm vào MH chính</B> rồi bấm <B>Thêm</B>.</>]]
    : [[null, <>Mở link app bằng <B>Chrome</B>.</>], [EllipsisVertical, <>Bấm nút ba chấm góc trên bên phải.</>], [SquarePlus, <>Chọn <B>Thêm vào màn hình chính</B> hoặc <B>Cài đặt ứng dụng</B>.</>]];
  return (
    <Card>
      <CardHead title="Cài ra màn hình chính" />
      {done ? <p>App đã được cài trên máy này.</p> : (
        <>
          <Segmented small label="Loại máy" value={os} onChange={setOs} options={[{ id: 'ios', name: 'iPhone, iPad' }, { id: 'android', name: 'Android' }]} />
          <ol className="mt-3 space-y-2 text-[15px]">{steps.map(([Icon, text], i) => <li key={i} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint font-semibold">{Icon ? <Icon size={17} /> : i + 1}</span><span>{text}</span></li>)}</ol>
          {installEvent && <Button className="mt-3 w-full" onClick={async () => { await installEvent.prompt(); clearInstall(); }}>Cài ngay trên máy này</Button>}
          {inArtifact && <Note className="mt-3">Áp dụng cho bản đã đưa lên GitHub Pages hoặc Vercel, không phải trang xem trước này.</Note>}
        </>
      )}
    </Card>
  );
}
