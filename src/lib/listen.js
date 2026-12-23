// Micro trong app, dùng đường nào có sẵn:
// - Trên Claude: khả năng "dictation" (trình duyệt Chromium và app máy tính).
// - Bản cài thật: Web Speech API của trình duyệt (Chrome trên Android và máy tính, Safari).
// Nơi không cho dùng micro (app Claude trên điện thoại, app cài trên iPhone) thì can = false
// và màn hình nói chuyển sang ô chữ để dùng micro của bàn phím.
import { inArtifact } from './export.js';

const LANG = 'vi-VN';
const QUIET = 2500; // im lặng chừng này mili giây thì tự dừng
const SR = typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition;

let state = { can: !inArtifact && !!SR, status: 'idle', heard: '', error: '' };
const subs = new Set();
const set = (p) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
let stopNow = null;

let dictation = null;
if (inArtifact) window.claude?.use?.('dictation').then((d) => { dictation = d; if (d) set({ can: true }); }).catch(() => {});

const MSG = {
  denied: 'Chưa được phép dùng micro. Bạn có thể nói bằng micro trên bàn phím.',
  none: 'Máy này không cho app dùng micro trực tiếp. Hãy nói bằng micro trên bàn phím.',
  silent: 'Chưa nghe thấy gì. Bấm micro để thử lại.',
  network: 'Nhận giọng nói cần có mạng. Bạn vẫn gõ được vào ô bên trên.',
  busy: 'Micro đang bận. Đợi một chút rồi bấm lại.',
};

export const listen = {
  get: () => state,
  subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
  stop: () => stopNow?.(),
  /** Phải gọi thẳng từ thao tác chạm của người dùng, trình duyệt mới cho mở micro. */
  start() {
    if (!state.can || state.status !== 'idle') return;
    set({ status: 'starting', heard: '', error: '' });
    if (dictation) viaClaude(); else viaBrowser();
  },
};

function viaBrowser() {
  const r = new SR();
  r.lang = LANG;
  r.interimResults = true;
  r.continuous = false;
  let failed = false;
  r.onstart = () => set({ status: 'listening' });
  r.onresult = (e) => set({ heard: [...e.results].map((x) => x[0].transcript.trim()).join(' ') });
  r.onerror = ({ error }) => {
    if (error === 'aborted') return;
    failed = true;
    if (error === 'not-allowed' || error === 'audio-capture') set({ can: false, error: MSG.denied });
    else if (error === 'service-not-allowed' || error === 'language-not-supported') set({ can: false, error: MSG.none });
    else set({ error: error === 'network' ? MSG.network : MSG.silent });
  };
  r.onend = () => { stopNow = null; set({ status: 'idle', error: state.error || (!failed && !state.heard ? MSG.silent : '') }); };
  stopNow = () => r.stop();
  try { r.start(); } catch { stopNow = null; set({ status: 'idle', can: false, error: MSG.none }); }
}

function viaClaude() {
  const d = dictation;
  let done = '';
  let timer = null;
  const quiet = () => { clearTimeout(timer); timer = setTimeout(() => d.stop(), QUIET); };
  const off = [
    d.onPartial(({ text }) => { if (text) quiet(); set({ heard: (done + (text ? ' ' + text : '')).replace(/\s+/g, ' ').trim() }); }),
    d.onFinal(({ text }) => { done = (done + ' ' + text).replace(/\s+/g, ' ').trim(); set({ heard: done }); quiet(); }),
    d.onState(({ state: s }) => { if (s === 'listening') set({ status: 'listening' }); if (s === 'idle') end(); }),
  ];
  const end = () => {
    clearTimeout(timer);
    off.forEach((f) => f());
    stopNow = null;
    set({ status: 'idle', error: state.error || (done ? '' : MSG.silent) });
  };
  stopNow = () => d.stop();
  d.start({ language: 'vi' }).catch(({ code }) => {
    if (code === 'not_granted') set({ can: false, error: MSG.denied });
    else if (code === 'unavailable') set({ can: false, error: MSG.none });
    else if (code === 'rate_limited' || code === 'upstream_error') set({ error: MSG.busy });
    if (state.status !== 'idle') end();
  });
}
