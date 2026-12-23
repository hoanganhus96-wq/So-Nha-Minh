import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { inArtifact } from './lib/export.js';
import './index.css';

const start = (hot) => createRoot(document.getElementById('root')).render(<App hot={hot} />);
// Khi Artifact được cập nhật lúc đang mở, Claude trả lại phần đang nhập dở.
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);

if (!inArtifact && import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
