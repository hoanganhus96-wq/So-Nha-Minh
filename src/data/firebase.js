// Đồng bộ thời gian thực qua Cloud Firestore.
//
// Mọi bản ghi nằm ở families/{FAMILY}/items/{id}, mỗi bản ghi có:
//   kind       'tx' | 'goals' | 'settings'
//   doc        nội dung (null nếu đã xóa, để máy kia biết mà xóa theo)
//   updatedAt  giờ máy chủ. Máy nào cũng chỉ hỏi "có gì mới hơn lần trước không",
//              nên số lượt đọc rất nhỏ so với hạn mức miễn phí.
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, connectAuthEmulator,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where, onSnapshot,
  serverTimestamp, setDoc, writeBatch, Timestamp, terminate, clearIndexedDbPersistence, connectFirestoreEmulator, waitForPendingWrites,
} from 'firebase/firestore';

const FAMILY = 'nha-minh';
const OVERLAP = 10 * 60 * 1000; // đọc lùi 10 phút để không sót bản ghi tới muộn
let closing = Promise.resolve(); // chờ phiên cũ đóng hẳn trước khi mở phiên mới
const docId = (op) => (op.kind === 'settings' ? 'settings' : `${op.kind}_${op.id}`);

export async function openFirebase(config) {
  await closing;
  // Tên phải cố định: Firebase dựa vào tên này để nhớ đăng nhập và các thay đổi chưa gửi.
  const app = initializeApp(config, 'so-nha-minh');
  const auth = getAuth(app);
  auth.languageCode = 'vi';
  const db = initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (config.emulator) { // chỉ dùng khi chạy thử với Firebase Emulator
    connectAuthEmulator(auth, `http://${config.emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, config.emulator, 8080);
  }
  const items = collection(db, 'families', FAMILY, 'items');

  return {
    onUser: (cb) => onAuthStateChanged(auth, cb),
    loginEmail: (email, password) => signInWithEmailAndPassword(auth, email.trim(), password),
    loginGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),

    /** Tạo cầu nối cho store.connect(): nghe thay đổi từ máy kia và đẩy thay đổi của máy này. */
    remote({ onStatus, onError, onIncoming }) {
      const me = auth.currentUser.uid;
      const payload = (op) => ({ kind: op.kind, doc: op.doc, by: me, updatedAt: serverTimestamp() });
      return {
        listen(cursor, onChange) {
          let ready = false;
          const since = Timestamp.fromMillis(Math.max(0, cursor - OVERLAP));
          return onSnapshot(query(items, where('updatedAt', '>', since)), { includeMetadataChanges: true }, (snap) => {
            const ops = [];
            let newest = 0;
            for (const ch of snap.docChanges()) {
              if (ch.type === 'removed') continue;
              const x = ch.doc.data();
              ops.push({ kind: x.kind, id: x.kind === 'settings' ? 'settings' : ch.doc.id.slice(x.kind.length + 1), doc: x.doc });
              if (!ch.doc.metadata.hasPendingWrites) newest = Math.max(newest, x.updatedAt?.toMillis() || 0);
              if (ready && x.by !== me && x.kind === 'tx' && x.doc && ch.type === 'added') onIncoming(x.doc);
            }
            if (ops.length) onChange(ops, newest);
            if (!snap.metadata.fromCache) ready = true;
            onStatus(snap.metadata.fromCache ? 'offline' : snap.metadata.hasPendingWrites ? 'syncing' : 'synced', { empty: snap.empty && !cursor });
          }, onError);
        },
        push(ops) {
          if (ops.length === 1) return void setDoc(doc(items, docId(ops[0])), payload(ops[0])).catch(onError);
          for (let i = 0; i < ops.length; i += 400) {
            const batch = writeBatch(db);
            for (const op of ops.slice(i, i + 400)) batch.set(doc(items, docId(op)), payload(op));
            batch.commit().catch(onError);
          }
        },
      };
    },

    /** Đăng xuất và xóa bản sao dữ liệu trên máy này. */
    async logout() {
      await Promise.race([waitForPendingWrites(db), new Promise((r) => setTimeout(r, 4000))]);
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {});
      await deleteApp(app);
    },
    close() {
      closing = terminate(db).then(() => deleteApp(app)).catch(() => {});
      return closing;
    },
  };
}
