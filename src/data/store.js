// Kho dữ liệu dùng chung cho cả hai chế độ.
// - Trên máy này: chỉ lưu localStorage.
// - Online: vẫn giữ bản sao localStorage (mở app là có số ngay, mất mạng vẫn dùng được) và nối thêm `remote`.
import { DEFAULT_SETTINGS } from '../lib/categories.js';

const empty = () => ({ tx: {}, goals: {}, settings: DEFAULT_SETTINGS });
const mergeSettings = (s) => ({
  ...DEFAULT_SETTINGS, ...s,
  names: { ...DEFAULT_SETTINGS.names, ...s?.names },
  opening: { ...DEFAULT_SETTINGS.opening, ...s?.opening },
  budgets: { ...DEFAULT_SETTINGS.budgets, ...s?.budgets },
  fixed: Array.isArray(s?.fixed) ? s.fixed : [],
});

export function createStore({ key, seed }) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* bộ nhớ bị chặn: vẫn chạy được trong phiên này */ }
  const start = saved || (seed ? seed() : empty());
  let state = { tx: start.tx || {}, goals: start.goals || {}, settings: mergeSettings(start.settings) };
  let cursor = saved?.cursor || 0; // mốc đồng bộ cuối, để lần sau chỉ tải phần thay đổi
  let remote = null;
  let timer = null;
  const subs = new Set();

  const persist = () => {
    clearTimeout(timer);
    timer = null;
    try { localStorage.setItem(key, JSON.stringify({ ...state, cursor })); } catch { /* đầy hoặc bị chặn */ }
  };
  const commit = (next) => {
    state = next;
    subs.forEach((f) => f());
    if (!timer) timer = setTimeout(persist, 150);
  };
  const flush = () => { if (timer) persist(); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', flush);

  const apply = (s, op) => {
    if (op.kind === 'settings') return { ...s, settings: mergeSettings(op.doc) };
    const bag = { ...s[op.kind] };
    if (op.doc) bag[op.id] = op.doc;
    else delete bag[op.id];
    return { ...s, [op.kind]: bag };
  };
  /** op = { kind: 'tx' | 'goals' | 'settings', id, doc } ; doc = null nghĩa là xóa */
  const write = (ops) => {
    const sent = ops.map((op) => ({ ...op, was: op.kind === 'tx' ? state.tx[op.id] : undefined }));
    commit(ops.reduce(apply, state));
    remote?.push(sent);
  };

  return {
    get: () => state,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
    put: (kind, doc) => write([{ kind, id: doc.id, doc }]),
    remove: (kind, id) => write([{ kind, id, doc: null }]),
    saveSettings: (patch) => write([{ kind: 'settings', id: 'settings', doc: { ...state.settings, ...patch } }]),
    /** Nhập dữ liệu: mode 'merge' gộp thêm, 'replace' thay toàn bộ */
    load(data, mode) {
      const ops = [];
      for (const kind of ['tx', 'goals']) {
        if (mode === 'replace') for (const id of Object.keys(state[kind])) if (!data[kind][id]) ops.push({ kind, id, doc: null });
        for (const doc of Object.values(data[kind])) ops.push({ kind, id: doc.id, doc });
      }
      if (data.settings && mode === 'replace') ops.push({ kind: 'settings', id: 'settings', doc: mergeSettings(data.settings) });
      write(ops);
    },
    reset: () => { commit(empty()); persist(); },
    connect(r) {
      remote = r;
      return r.listen(cursor, (ops, newCursor) => {
        if (newCursor > cursor) cursor = newCursor;
        commit(ops.reduce(apply, state));
      });
    },
    forget() { clearTimeout(timer); timer = null; subs.clear(); remote = null; removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); localStorage.removeItem(key); },
    close() { flush(); subs.clear(); remote = null; removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); },
  };
}
