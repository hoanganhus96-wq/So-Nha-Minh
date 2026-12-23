// Khóa PIN trên từng máy. PIN không lưu nguyên văn mà lưu dạng băm có muối.
// Đây là lớp chặn người cầm máy; lớp bảo vệ dữ liệu trên mạng là đăng nhập + Rules của Firestore.
const KEY = 'snm:pin';
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hash(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150_000 }, key, 256));
}

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); return true; } catch { return false; } };

export const hasPin = () => !!read();
export const pinLength = () => read()?.len || 4;
export const clearPin = () => write(null);
export async function setPin(pin) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return write({ salt, hash: await hash(pin, salt), len: pin.length, fails: 0, until: 0 });
}
export const waitSeconds = () => Math.max(0, Math.ceil(((read()?.until || 0) - Date.now()) / 1000));

/** Sai 5 lần thì chờ 30 giây, sai tiếp thì chờ lâu gấp đôi. */
export async function checkPin(pin) {
  const s = read();
  if (!s) return true;
  if (waitSeconds()) return false;
  if ((await hash(pin, s.salt)) === s.hash) { write({ ...s, fails: 0, until: 0 }); return true; }
  const fails = s.fails + 1;
  write({ ...s, fails, until: fails >= 5 ? Date.now() + 30_000 * 2 ** Math.min(fails - 5, 6) : 0 });
  return false;
}
