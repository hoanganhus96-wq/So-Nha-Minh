import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { LayoutDashboard, ReceiptText, Plus, Target, ChartColumn, Settings as Gear, LockKeyhole, Cloud, CloudOff, CloudAlert, RefreshCw, Smartphone, Mic } from 'lucide-react';
import { createStore } from './data/store.js';
import { claudeRemote } from './data/claude.js';
import { loadConfig } from './data/config.js';
import { sampleData } from './lib/sample.js';
import { inArtifact } from './lib/export.js';
import { applyContent, catOf } from './lib/categories.js';
import { foldAll, foldOpening } from './lib/legacy.js';
import { monthOf, today, vnd } from './lib/format.js';
import { listen } from './lib/listen.js';
import { clearPin, hasPin } from './lib/pin.js';
import { AppContext, Button, IconButton, Segmented, Sheet, cx } from './ui/kit.jsx';
import Dashboard from './screens/Dashboard.jsx';
import History from './screens/History.jsx';
import Goals from './screens/Goals.jsx';
import Report from './screens/Report.jsx';
import Settings, { NamesSheet } from './screens/Settings.jsx';
import Entry from './screens/Entry.jsx';
import Voice from './screens/Voice.jsx';
import Lock from './screens/Lock.jsx';
import Login from './screens/Login.jsx';

const LOCAL = 'snm:local';
const TABS = [
  { id: 'tong-quan', name: 'Tổng quan', icon: LayoutDashboard, Screen: Dashboard },
  { id: 'lich-su', name: 'Lịch sử', icon: ReceiptText, Screen: History },
  { id: 'muc-tieu', name: 'Mục tiêu', icon: Target, Screen: Goals },
  { id: 'bao-cao', name: 'Báo cáo', icon: ChartColumn, Screen: Report },
  { id: 'cai-dat', name: 'Cài đặt', icon: Gear, Screen: Settings },
];
const STATUS = {
  local: ['Trên máy này', Smartphone], connecting: ['Đang kết nối', RefreshCw], syncing: ['Đang đồng bộ', RefreshCw],
  synced: ['Đã đồng bộ', Cloud], offline: ['Đang ngoại tuyến', CloudOff], denied: ['Không có quyền', CloudAlert], full: ['Sổ online đã đầy', CloudAlert],
};

const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };

function usePrefs() {
  const [prefs, set] = useState(() => load('snm:prefs', { me: null, mode: null, lockAfter: 60 }));
  const setPrefs = useCallback((p) => set((x) => {
    const n = { ...x, ...p };
    try { localStorage.setItem('snm:prefs', JSON.stringify(n)); } catch { /* bị chặn: chỉ nhớ trong phiên này */ }
    return n;
  }), []);
  return [prefs, setPrefs];
}

/** Mở kho dữ liệu theo chế độ đang chọn. */
function useBackend(mode, config, onIncoming) {
  const [b, set] = useState({ phase: 'loading' });
  const incoming = useRef(onIncoming);
  incoming.current = onIncoming;
  useEffect(() => {
    set({ phase: 'loading' });
    if (mode === 'local') {
      const store = createStore({ key: LOCAL, seed: sampleData });
      set({ phase: 'ready', store, status: 'local' });
      return () => store.close();
    }
    if (mode !== 'online') return;
    if (config.claude) {
      const store = createStore({ key: 'snm:claude' });
      set({ phase: 'ready', store, status: 'connecting' });
      const stop = store.connect(claudeRemote({
        onStatus: (s) => set((x) => (x.store !== store || x.status === s ? x : { ...x, status: s })),
        onError: (e) => console.error('Đồng bộ:', e),
        onIncoming: (t) => incoming.current(t),
      }));
      return () => { stop(); store.close(); };
    }
    let dead = false;
    let fb, store, stop, off;
    const status = (s) => !dead && set((x) => (x.status === s ? x : { ...x, status: s }));
    import('./data/firebase.js').then(async ({ openFirebase }) => {
      if (dead) return;
      const opened = await openFirebase(config);
      if (dead) return void opened.close();
      fb = opened;
      off = fb.onUser((user) => {
        stop?.();
        store?.close();
        store = stop = null;
        if (dead) return;
        if (!user) return set({ phase: 'login', fb });
        store = createStore({ key: 'snm:cloud:' + config.projectId });
        set({
          phase: 'ready', store, user, status: 'connecting',
          logout: async () => { off(); stop?.(); const s = store; store = null; dead = true; await fb.logout(); s.forget(); fb = null; },
        });
        stop = store.connect(fb.remote({
          onStatus: status,
          onError: (e) => { console.error('Đồng bộ:', e); status(e.code === 'permission-denied' ? 'denied' : 'offline'); },
          onIncoming: (t) => incoming.current(t),
        }));
      });
    }).catch((e) => { console.error(e); if (!dead) set({ phase: 'error' }); });
    return () => { dead = true; off?.(); stop?.(); store?.close(); fb?.close(); };
  }, [mode, config]);
  return b;
}

export default function App({ hot }) {
  const [boot, setBoot] = useState(0);
  const [cfg, setCfg] = useState(null);
  useEffect(() => { loadConfig(load('snm:prefs', {}).mode).then(setCfg); }, []);
  if (!cfg) return <Center>Đang mở sổ…</Center>;
  return <Root key={boot} cfg={cfg} setConfig={(config) => setCfg({ config, from: 'device' })} restart={() => setBoot(boot + 1)} hot={hot} />;
}

function Root({ cfg, setConfig, restart, hot }) {
  const [prefs, setPrefs] = usePrefs();
  const mode = (prefs.mode || (cfg.from === 'web' ? 'online' : 'local')) === 'online' && cfg.config ? 'online' : 'local';
  const [locked, setLocked] = useState(hasPin);
  const [note, setNote] = useState(null);
  const toast = useCallback((text, undo) => setNote({ text, undo, key: Math.random() }), []);
  const b = useBackend(mode, cfg.config, (t) => toast(`Vừa có thêm: ${t.note || catOf(t).name} ${vnd(t.amount)}`));
  // Đã mở được sổ online một lần thì lần sau luôn vào sổ online, kể cả khi mạng chậm.
  useEffect(() => { if (inArtifact && cfg.from === 'web' && !prefs.mode) setPrefs({ mode: 'online' }); }, [cfg, prefs.mode, setPrefs]);
  const unlock = useCallback(() => setLocked(false), []);

  useEffect(() => {
    let left = 0;
    const h = () => {
      if (document.hidden) left = Date.now();
      else if (left && hasPin() && Date.now() - left >= prefs.lockAfter * 1000) setLocked(true);
    };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, [prefs.lockAfter]);

  const logout = async () => { await b.logout?.(); clearPin(); setPrefs({ me: null }); restart(); };
  const forgot = async () => {
    if (mode === 'online' && !cfg.config.claude) return logout();
    if (mode === 'online') { clearPin(); return setLocked(false); }
    b.store?.forget();
    clearPin();
    restart();
  };

  if (locked) return <Lock online={mode === 'online'} claude={!!cfg.config?.claude} onUnlock={unlock} onForgot={forgot} />;
  if (b.phase === 'login') return <Login fb={b.fb} onLocal={() => setPrefs({ mode: 'local' })} />;
  if (b.phase === 'error') return <Center>Chưa mở được kết nối Firebase. Kiểm tra mạng hoặc cấu hình.<Button className="mt-4" onClick={() => setPrefs({ mode: 'local' })}>Dùng trên máy này</Button></Center>;
  if (b.phase !== 'ready') return <Center>Đang mở sổ…</Center>;
  return <Main {...{ b, mode, prefs, setPrefs, cfg, setConfig, toast, note, setNote, logout, hot }} lockNow={() => setLocked(true)} />;
}

const Center = ({ children }) => <main className="grid min-h-dvh place-content-center justify-items-center p-6 text-center">{children}</main>;

const readTab = () => TABS.find((t) => t.id === location.hash.slice(1))?.id || 'tong-quan';

function Main({ b, mode, prefs, setPrefs, cfg, setConfig, toast, note, setNote, logout, lockNow, hot }) {
  const { store, status, user } = b;
  const state = useSyncExternalStore(store.subscribe, store.get);
  const settings = useMemo(() => ({ ...state.settings, opening: foldOpening(state.settings.opening) }), [state.settings]);
  const { content } = state.settings;
  const { names } = settings;
  // Tên mục do người dùng đặt phải áp dụng trước khi tính, và đổi tên thì mọi bảng tính lại.
  const txs = useMemo(() => { applyContent(content); return foldAll(state.tx); }, [state.tx, content]);
  const goals = useMemo(() => Object.values(state.goals).sort((a, z) => (a.createdAt || 0) - (z.createdAt || 0)), [state.goals]);
  const [tab, setTab] = useState(readTab);
  const [month, setMonth] = useState(hot?.month || monthOf(today()));
  const [entry, setEntry] = useState(() => (location.hash === '#them' ? {} : hot?.entry || null));
  const [voice, setVoice] = useState(() => (location.hash === '#noi' ? '' : hot?.voice ?? null)); // null = đang đóng
  const spoken = useRef('');
  const [fresh, setFresh] = useState(false);
  const [installEvent, setInstall] = useState(null);
  const draft = useRef(null);
  const me = prefs.me || 'chong';

  useEffect(() => {
    const h = () => { setTab(readTab()); if (location.hash === '#them') setEntry({}); if (location.hash === '#noi') setVoice(''); scrollTo(0, 0); };
    const i = (e) => { e.preventDefault(); setInstall(e); };
    addEventListener('hashchange', h);
    addEventListener('beforeinstallprompt', i);
    return () => { removeEventListener('hashchange', h); removeEventListener('beforeinstallprompt', i); };
  }, []);
  // Mở micro và bàn phím ngay trong thao tác chạm: trình duyệt điện thoại chỉ cho phép lúc đó.
  const openVoice = useCallback(() => { listen.start(); flushSync(() => { setEntry(null); setVoice(''); }); }, []);
  useEffect(() => {
    const h = (e) => {
      const k = e.key.toLowerCase();
      if ((k === 'n' || k === 'g') && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); if (k === 'n') setEntry({}); else openVoice(); }
    };
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, [openVoice]);
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ({ month, entry: entry && draft.current, voice: voice === null ? null : spoken.current })); }, [month, entry, voice]);

  const go = (id) => { location.hash = id; };
  const removeTx = (t) => { store.remove('tx', t.id); toast(`Đã xóa: ${t.note || catOf(t).name}`, () => store.put('tx', t)); };
  const onDraft = useCallback((d) => { draft.current = d; }, []);
  const onText = useCallback((t) => { spoken.current = t; }, []);
  const closeEntry = (saved) => {
    setEntry(null);
    setVoice(null);
    draft.current = null;
    if (location.hash === '#them' || location.hash === '#noi') location.hash = 'tong-quan';
    if (saved && monthOf(saved.date) !== month) setMonth(monthOf(saved.date));
  };

  const [statusText, StatusIcon] = STATUS[status];
  const ctx = {
    state, store, txs, goals, settings, names, me, prefs, setPrefs, month, setMonth, go, toast, removeTx, openEntry: (t = {}) => setEntry(t),
    mode, setMode: (m) => setPrefs({ mode: m }), config: cfg.config, configFrom: cfg.from, setConfig, user, logout, status, statusText, lockNow,
    startReal: () => (inArtifact && mode === 'local' && settings.sample ? setPrefs({ mode: 'online' }) : setFresh(true)), oldPot: state.settings.opening.chung || 0, installEvent, clearInstall: () => setInstall(null),
  };
  const { Screen, name: title } = TABS.find((t) => t.id === tab);
  const emptyCloud = mode === 'online' && status === 'synced' && !txs.length && !settings.ready;
  const local = emptyCloud ? load(LOCAL, null) : null;

  return (
    <AppContext.Provider value={ctx}>
      <div className="lg:grid lg:grid-cols-[232px_1fr]">
        <nav aria-label="Điều hướng" className="sticky top-0 hidden h-dvh flex-col border-r border-herotint bg-hero p-4 text-white lg:flex">
          <p className="mb-5 px-3 pt-2 text-xl font-bold">Sổ Nhà Mình</p>
          <button type="button" onClick={() => setEntry({})} className="mb-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-[#4b2354]"><Plus size={20} />Thêm giao dịch</button>
          <button type="button" onClick={openVoice} className="-mt-2 mb-4 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-herosub/50 font-semibold"><Mic size={19} />Nhập bằng lời</button>
          {TABS.map((t) => <a key={t.id} href={`#${t.id}`} aria-current={tab === t.id ? 'page' : undefined} className={cx('mb-1 flex min-h-11 items-center gap-3 rounded-xl px-3', tab === t.id ? 'bg-herotint font-semibold' : 'text-herosub hover:bg-herotint/60')}><t.icon size={20} />{t.name}</a>)}
          <div className="mt-auto space-y-1 px-3 text-sm text-herosub">
            <p className="flex items-center gap-2"><StatusIcon size={16} />{statusText}</p>
            <p>Phím N để thêm, phím G để nói</p>
            {hasPin() && <button type="button" onClick={lockNow} className="flex min-h-11 items-center gap-2"><LockKeyhole size={16} />Khóa ngay</button>}
          </div>
        </nav>

        <div className="pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-6">
          <header className="bg-hero pt-[env(safe-area-inset-top)] text-white lg:hidden">
            <div className="flex h-14 items-center gap-1 pl-4 pr-1.5">
              <h1 className="flex-1 truncate text-lg font-bold">{tab === 'tong-quan' ? 'Sổ Nhà Mình' : title}</h1>
              <span className="flex items-center gap-1.5 text-sm text-herosub"><StatusIcon size={16} />{statusText}</span>
              {hasPin() && <IconButton label="Khóa ngay" onClick={lockNow} className="hover:bg-herotint"><LockKeyhole size={19} /></IconButton>}
              <IconButton label="Cài đặt" onClick={() => go('cai-dat')} className="hover:bg-herotint"><Gear size={20} /></IconButton>
            </div>
          </header>
          {status === 'denied' && <p role="alert" className="bg-badbg px-4 py-3 text-sm text-badtext lg:px-8">{cfg.config.claude ? 'Tài khoản Claude này mới có quyền xem nên chưa mở được sổ. Nhờ chủ sổ chia sẻ lại với quyền Người chỉnh sửa (Editor), rồi mở lại trang.' : <>Tài khoản {user?.email} chưa được phép vào sổ này. Kiểm tra lại hai email trong thẻ Rules của Firestore rồi mở lại app.</>}</p>}
          {status === 'full' && <p role="alert" className="bg-badbg px-4 py-3 text-sm text-badtext lg:px-8">Sổ online đã đầy nên khoản mới chỉ nằm trên máy này. Hãy xuất JSON để sao lưu.</p>}
          {emptyCloud && (
            <div className="mx-auto max-w-[1080px] px-4 pt-4 lg:px-8"><div className="rounded-2xl bg-card p-4">
              <p className="mb-3 font-semibold">Sổ online đã sẵn sàng và đang trống.</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setFresh(true)}>Bắt đầu sổ mới</Button>
                {local?.tx && !local.settings?.sample && <Button kind="soft" onClick={() => { store.load({ ...local, settings: { ...local.settings, ready: true } }, 'replace'); toast('Đã đưa dữ liệu lên online'); }}>Đưa {Object.keys(local.tx).length} giao dịch trên máy này lên</Button>}
                {inArtifact && (!local?.tx || local.settings?.sample) && <Button kind="soft" onClick={() => setPrefs({ mode: 'local' })}>Xem thử với dữ liệu mẫu</Button>}
              </div>
            </div></div>
          )}
          <main><Screen /></main>
        </div>
      </div>

      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-16 max-w-[560px] grid-cols-5 items-center">
          {[TABS[0], TABS[1], null, TABS[2], TABS[3]].map((t) => t ? (
            <a key={t.id} href={`#${t.id}`} aria-current={tab === t.id ? 'page' : undefined} className={cx('flex h-full flex-col items-center justify-center gap-0.5 text-xs', tab === t.id ? 'font-semibold text-brand' : 'text-sub')}><t.icon size={22} strokeWidth={tab === t.id ? 2.4 : 2} />{t.name}</a>
          ) : (
            <button key="add" type="button" aria-label="Thêm giao dịch" onClick={() => setEntry({})} className="mx-auto -mt-6 grid size-15 place-items-center rounded-full bg-brand text-onbrand shadow-lg ring-4 ring-bg transition active:scale-95"><Plus size={28} /></button>
          ))}
        </div>
      </nav>

      {voice !== null && <Voice initial={voice} onClose={closeEntry} onText={onText} />}
      {entry && <Entry initial={entry} onClose={closeEntry} onDraft={onDraft} onVoice={entry.id || entry.newId || entry.goalId ? undefined : openVoice} />}
      {fresh && <NamesSheet fresh onClose={() => setFresh(false)} />}
      {mode === 'online' && !prefs.me && !fresh && !emptyCloud && status !== 'denied' && (
        <Sheet title="Máy này của ai?" onClose={() => setPrefs({ me: 'chong' })}>
          <p className="mb-3">Khoản bạn nhập trên máy này sẽ tự ghi tên người đó. Đổi lại được trong Cài đặt.</p>
          <Segmented label="Máy này của ai" value={null} onChange={(v) => setPrefs({ me: v })} options={[{ id: 'chong', name: names.chong, dot: 'chong' }, { id: 'vo', name: names.vo, dot: 'vo' }]} />
        </Sheet>
      )}
      <Toast note={note} onDone={() => setNote(null)} />
    </AppContext.Provider>
  );
}

function Toast({ note, onDone }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => done.current(), note.undo ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [note]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 lg:bottom-6">
      {note && (
        <div className="pointer-events-auto flex min-h-12 max-w-full items-center gap-3 rounded-xl bg-ink py-1 pl-4 pr-2 text-[15px] text-bg shadow-lg">
          <span className="line-clamp-2 pr-2">{note.text}</span>
          {note.undo && <button type="button" onClick={() => { note.undo(); onDone(); }} className="min-h-11 shrink-0 rounded-lg px-3 font-semibold underline underline-offset-4">Hoàn tác</button>}
        </div>
      )}
    </div>
  );
}
