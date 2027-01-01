'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;

    async function registerServiceWorker() {
      try {
        const response = await fetch('/sw-version.json', { cache: 'no-store' });
        if (!response.ok) throw new Error(`Could not load service worker version (${response.status}).`);

        const versionData: unknown = await response.json();
        if (
          typeof versionData !== 'object'
          || versionData === null
          || !('version' in versionData)
          || typeof versionData.version !== 'string'
        ) {
          throw new Error('Service worker version response is invalid.');
        }

        await navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(versionData.version)}`, {
          updateViaCache: 'none',
        });
      } catch (error) {
        console.error('Mavuno service worker registration failed.', error);
      }
    }

    void registerServiceWorker();
  }, []);
  return null;
}
