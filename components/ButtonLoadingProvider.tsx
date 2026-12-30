'use client';

import { useEffect } from 'react';

export default function ButtonLoadingProvider() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement;
      const button = target.closest('button') as HTMLButtonElement | null;
      if (!button || button.disabled) return;
      if (button.dataset.noButtonLoading === 'true') return;
      if (button.dataset.loading === 'true') {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      button.dataset.loading = 'true';
      button.setAttribute('aria-busy', 'true');

      window.setTimeout(() => {
        button.dataset.loading = 'false';
        button.removeAttribute('aria-busy');
      }, 1800);
    }

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
