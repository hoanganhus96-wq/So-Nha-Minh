// Đồng bộ qua kho dữ liệu của chính trang Claude này (khả năng "db"). Không cần Firebase.
// Chỉ chủ trang và người được mời quyền chỉnh sửa mới đọc, ghi được (quy định ở phần khai báo db của trang).
//
// so/nha/muc/{settings | goals_<id>}      cài đặt và mục tiêu
// so/nha/q<năm>-<quý>/{id giao dịch}      giao dịch, chia theo quý tạo để mỗi ngăn luôn nhỏ
// Mỗi bản ghi: { kind, id, doc, by, at }. Xóa thì để doc = null, máy kia thấy mà xóa theo.
//
// Thay đổi chưa gửi được (mất mạng, trang chưa nối xong) nằm trong hàng chờ trên máy và tự gửi lại.
const ROOT = 'so/nha';
const FIRST = [2026, 4];
const BOX = 'snm:claude:cho';
const DAY = 86400000;

const wait = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
const use = (name) => Promise.resolve(globalThis.window?.claude?.use?.(name)).catch(() => null);
export const hasDb = (ms) => Promise.race([use('db').then(Boolean), wait(ms, false)]);

const quarterOf = (ms) => {
  const d = new Date(ms || 0);
  const [y, q] = [d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 3) + 1];
  return y > 2040 || y < FIRST[0] || (y === FIRST[0] && q < FIRST[1]) ? FIRST : [y, q];
};
const partOf = (createdAt) => `q${quarterOf(createdAt).join('-')}`;
export function parts(now) {
  const [ly, lq] = quarterOf(now + 92 * DAY); // thêm một quý tới, phòng khi app mở qua ngày đầu quý
  const out = [];
  for (let [y, q] = FIRST; y < ly || (y === ly && q <= lq); q === 4 ? (y++, q = 1) : q++) out.push(`q${y}-${q}`);
  return out;
}
/** op.was là bản trước khi sửa hoặc xóa: bản ghi phải ở nguyên ngăn cũ. */
export const pathOf = (op) => (op.kind === 'tx' ? `${ROOT}/${partOf((op.was || op.doc)?.createdAt)}/${op.id}` : `${ROOT}/muc/${op.kind === 'settings' ? 'settings' : `goals_${op.id}`}`);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bộ nhớ bị chặn: vẫn giữ trong phiên này */ } };

export function claudeRemote({ onStatus, onError, onIncoming }) {
  let device = load('snm:may', null);
  if (!device) save('snm:may', (device = Math.random().toString(36).slice(2, 12)));
  const box = load(BOX, {});
  const live = new Map(); // ngăn -> đang khớp với máy chủ?
  let total = Infinity;
  let db = null;
  let closed = false;
  let busy = false;
  let blocked = null;
  let slow = false;
  let again = null;
  let delay = 1000;
  let seq = Date.now();

  const report = () => {
    if (closed) return;
    const synced = live.size === total && [...live.values()].every(Boolean);
    onStatus(blocked || (synced ? (Object.keys(box).length ? 'syncing' : 'synced') : live.size === total || slow ? 'offline' : 'connecting'));
  };
  const block = (s) => { blocked = s; report(); };

  const send = async (path) => {
    const op = box[path];
    await db.doc(path).set({ kind: op.kind, id: op.id, doc: op.doc, by: device, at: Date.now() });
    if (box[path]?.n === op.n) delete box[path];
  };
  const flush = async () => {
    if (busy || !db || closed || (blocked && blocked !== 'full')) return;
    busy = true;
    clearTimeout(again);
    try {
      for (let todo; !closed && (todo = Object.keys(box).slice(0, 4)).length;) {
        const done = await Promise.allSettled(todo.map(send));
        save(BOX, box);
        const bad = done.find((x) => x.status === 'rejected');
        if (bad) throw bad.reason;
        delay = 1000;
        if (blocked === 'full') blocked = null;
      }
    } catch (e) {
      onError(e);
      if (e?.code === 'invalid_argument') blocked = 'denied';
      else if (e?.code === 'quota_exceeded') blocked = 'full';
      if (blocked !== 'denied' && !closed) { again = setTimeout(flush, delay); delay = Math.min(delay * 2, 60000); }
    }
    busy = false;
    report();
  };

  return {
    push(ops) {
      for (const { kind, id, doc, was } of ops) {
        const path = pathOf({ kind, id, doc, was });
        // Qua JSON để bỏ các trường undefined, kho dữ liệu chỉ nhận JSON thuần.
        box[path] = JSON.parse(JSON.stringify({ kind, id, doc, n: ++seq }));
      }
      save(BOX, box);
      report();
      flush();
    },
    listen(cursor, onChange) {
      const offs = [];
      const online = () => { delay = 1000; flush(); };
      addEventListener('online', online);
      const timer = setTimeout(() => { slow = true; report(); }, 10000);
      (async () => {
        db = await use('db');
        if (closed) return;
        if (!db) { slow = true; return report(); }
        const user = await Promise.race([use('user'), wait(8000, null)]);
        if (user && !(await user.canEdit())) return block('denied');
        if (closed) return;
        const cols = ['muc', ...parts(Date.now())];
        total = cols.length;
        cols.forEach((name, i) => {
          const col = db.collection(`${ROOT}/${name}`);
          // Ngăn cũ hiếm khi đổi: máy đã đồng bộ rồi thì chỉ tải phần mới, đọc lùi 7 ngày cho chắc.
          const query = cursor && i > 0 && i < cols.length - 3 ? col.where('at', '>', cursor - 7 * DAY) : col;
          const seen = new Map();
          offs.push(query.onSnapshot((snap) => {
            // Bản lưu tạm có thể cũ hơn sổ trên máy này nên không lấy.
            if (snap.metadata.fromCache) { if (live.has(name)) live.set(name, false); return report(); }
            const first = !live.has(name);
            const ops = [];
            for (const d of snap.docs) {
              if (seen.get(d.id) === d || box[`${ROOT}/${name}/${d.id}`]) continue;
              const x = d.data();
              if (!first && !seen.has(d.id) && x.by !== device && x.kind === 'tx' && x.doc) onIncoming(x.doc);
              seen.set(d.id, d);
              if (['tx', 'goals', 'settings'].includes(x.kind) && x.id) ops.push({ kind: x.kind, id: x.id, doc: x.doc });
            }
            live.set(name, true);
            const all = live.size === total;
            if (all) clearTimeout(timer);
            if (ops.length || (first && all)) onChange(ops, all ? Date.now() : 0);
            report();
          }, (e) => { live.set(name, false); onError(e); if (e?.code === 'revoked') block('offline'); else report(); }));
        });
        flush();
      })();
      report();
      return () => { closed = true; clearTimeout(timer); clearTimeout(again); removeEventListener('online', online); offs.forEach((f) => f()); };
    },
  };
}
