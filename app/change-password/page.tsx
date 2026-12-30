'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ChangePasswordRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    async function redirectToProfileModal() {
      const response = await fetch('/api/auth/me');
      const data = await response.json();
      const role = data.user?.role;
      const destination = role === 'DRIVER' ? '/driver' : role === 'SACCO' ? '/sacco' : role === 'TRACTOR_OWNER' ? '/owner' : '/login';
      router.replace(destination === '/login' ? destination : `${destination}?tab=profile&modal=change-password&open=true`);
      router.refresh();
    }
    void redirectToProfileModal();
  }, [router]);

  return null;
}
