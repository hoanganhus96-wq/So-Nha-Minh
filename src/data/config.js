// Cấu hình Firebase lấy từ một trong hai nơi, ưu tiên theo thứ tự:
// 1. docs/config.json trên web (điền một lần, mọi máy tự nhận)
// 2. Dán trong Cài đặt của app (chỉ có tác dụng trên máy đó)
import { inArtifact } from '../lib/export.js';
import { hasDb } from './claude.js';

const KEY = 'snm:firebase';
const NEED = ['apiKey', 'authDomain', 'projectId', 'appId'];
export const valid = (c) => !!c && NEED.every((k) => typeof c[k] === 'string' && c[k].length > 3);

export async function loadConfig(mode) {
  // Trên Claude: sổ online nằm ngay trong trang này, không cần cấu hình gì.
  if (inArtifact) return { config: { claude: true }, from: mode || !(await hasDb(10000)) ? 'device' : 'web' };
  {
    try {
      const res = await fetch('./config.json', { cache: 'no-cache' });
      const c = (await res.json()).firebase;
      if (valid(c)) return { config: c, from: 'web' };
    } catch { /* chưa có file cấu hình */ }
  }
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    if (valid(c)) return { config: c, from: 'device' };
  } catch { /* bỏ qua */ }
  return { config: null, from: null };
}

/** Nhận nguyên đoạn "const firebaseConfig = {...}" chép từ Firebase, hoặc JSON. Không chạy mã, chỉ nhặt từng cặp khóa/giá trị. */
export function parseConfig(text) {
  const c = {};
  for (const m of String(text).matchAll(/["']?(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId|measurementId)["']?\s*:\s*["']([^"']+)["']/g)) c[m[1]] = m[2];
  return valid(c) ? c : null;
}
export const saveConfig = (c) => { c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY); };

export const rulesText = (emails) => `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Chỉ hai tài khoản này được đọc và ghi
    function laNguoiNha() {
      return request.auth != null
        && request.auth.token.email in [${emails.map((e) => `'${e}'`).join(', ')}];
    }
    match /families/{family}/{document=**} {
      allow read, write: if laNguoiNha();
    }
  }
}`;
