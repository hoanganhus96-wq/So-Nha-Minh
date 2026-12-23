// Thử đồng bộ hai máy qua một kho dữ liệu giả có cùng cách hoạt động với khả năng "db" của Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parts, pathOf } from '../src/data/claude.js';

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
function server() {
  const docs = new Map();
  const subs = new Set();
  const fire = () => subs.forEach((f) => f());
  let down = false;
  const db = {
    doc: (path) => ({ set: async (v) => { await tick(2); if (down) throw { code: 'unavailable' }; docs.set(path, { id: path.split('/').pop(), data: () => v }); fire(); } }),
    collection: (c) => {
      const q = (keep) => ({
        where: (f, _, v) => q((d) => d[f] > v),
        onSnapshot: (next) => { const f = () => !down && next({ metadata: { fromCache: false }, docs: [...docs].filter(([p, d]) => p.slice(0, p.lastIndexOf('/')) === c && keep(d.data())).map(([, d]) => d) }); subs.add(f); setTimeout(f, 3); return () => subs.delete(f); },
      });
      return q(() => true);
    },
  };
  return { db, docs, down: (v) => { down = v; if (!v) fire(); } };
}
async function phone(s, canEdit = true) {
  const mem = new Map();
  const handlers = new Set();
  const env = {
    localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) },
    window: { claude: { use: async (n) => (n === 'db' ? s.db : { canEdit: async () => canEdit }) } },
    addEventListener: (_, f) => handlers.add(f), removeEventListener: () => {}, document: { addEventListener() {}, removeEventListener() {} },
  };
  const on = async (f) => { Object.assign(globalThis, env); const r = await f(); return r; };
  const open = () => on(async () => {
    const { claudeRemote } = await import('../src/data/claude.js');
    const { createStore } = await import('../src/data/store.js');
    const store = createStore({ key: 'k' });
    const p = { store, status: '', news: [] };
    p.stop = store.connect(claudeRemote({ onStatus: (x) => { p.status = x; }, onError() {}, onIncoming: (t) => p.news.push(t.id) }));
    await tick();
    return p;
  });
  return { open, on, online: () => handlers.forEach((f) => f()) };
}
const tx = (id, o) => ({ id, type: 'chi', cat: 'dicho', amount: 1000, who: 'vo', wallet: 'vo', purpose: 'chung', date: '2026-12-10', createdAt: Date.UTC(2026, 11, 10), ...o });

test('chia ngăn theo quý, sửa xóa vẫn ở ngăn cũ', () => {
  assert.deepEqual(parts(Date.UTC(2027, 0, 5)), ['q2026-4', 'q2027-1', 'q2027-2']);
  assert.equal(pathOf({ kind: 'tx', id: 'a', doc: null, was: tx('a', { createdAt: Date.UTC(2027, 3, 1) }) }), 'so/nha/q2027-2/a');
  assert.equal(pathOf({ kind: 'tx', id: 'a', doc: tx('a', { createdAt: 5 }) }), 'so/nha/q2026-4/a');
  assert.equal(pathOf({ kind: 'settings', id: 'settings' }), 'so/nha/muc/settings');
});
test('hai máy thấy nhau, mất mạng rồi gửi bù, tắt mở lại không mất', async () => {
  const s = server();
  const [A, B] = [await phone(s), await phone(s)];
  let a = await A.open();
  const b = await B.open();
  assert.equal(a.status, 'synced');
  await A.on(() => { a.store.put('tx', tx('t1')); a.store.saveSettings({ ready: true, budgets: { moi: 5 } }); });
  await tick();
  assert.equal(b.store.get().tx.t1.amount, 1000);
  assert.equal(b.store.get().settings.budgets.moi, 5);
  assert.deepEqual(b.news, ['t1']);
  assert.deepEqual(a.news, []);
  await B.on(() => b.store.put('tx', tx('t1', { amount: 2000 })));
  await tick();
  assert.equal(a.store.get().tx.t1.amount, 2000);
  await B.on(() => b.store.remove('tx', 't1'));
  await tick();
  assert.equal(a.store.get().tx.t1, undefined);
  s.down(true);
  await A.on(async () => { a.store.put('tx', tx('t2')); await tick(); a.stop(); a.store.close(); });
  assert.equal(a.status, 'syncing');
  s.down(false);
  a = await A.open();
  await tick();
  assert.equal(a.store.get().tx.t2.amount, 1000);
  assert.equal(a.status, 'synced');
  assert.equal(b.store.get().tx.t2.amount, 1000);
  a.stop(); b.stop();
});
test('người chỉ được xem thì báo không có quyền, không ghi gì', async () => {
  const s = server();
  const C = await phone(s, false);
  const c = await C.open();
  assert.equal(c.status, 'denied');
  await C.on(() => c.store.put('tx', tx('x')));
  await tick();
  assert.equal(s.docs.size, 0);
  c.stop();
});
