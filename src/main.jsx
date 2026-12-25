import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { initServiceWorker } from './pwa/registerSW.js';

initServiceWorker();

createRoot(document.getElementById('root')).render(<App />);
