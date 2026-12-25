import { registerSW } from 'virtual:pwa-register';

export function initServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        // App shell cached for offline availability
      },
      onRegisterError(error) {
        console.warn('Service worker registration skipped:', error);
      },
    });
  } catch (err) {
    console.warn('Service worker unavailable in this context:', err);
  }
}
