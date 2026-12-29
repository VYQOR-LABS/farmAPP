'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Sprout, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine);
    updateConnection();
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);

    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  function retryConnection() {
    setChecking(true);
    window.setTimeout(() => {
      if (navigator.onLine) {
        window.location.reload();
        return;
      }
      setIsOnline(false);
      setChecking(false);
    }, 700);
  }

  return (
    <main className="min-h-dvh bg-[#FFF8F1] lg:grid lg:grid-cols-[minmax(320px,0.9fr)_minmax(480px,1.1fr)]">
      <section className="relative hidden min-h-dvh overflow-hidden bg-[#C2410C] lg:block">
        <div className="field-pattern absolute inset-0" />
        <div className="relative flex min-h-dvh flex-col justify-between p-12 text-white">
          <Link href="/" className="flex w-fit items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#F97316]"><Sprout size={28} /></span>
            <span><b className="block text-xl">PayAssure</b><span className="text-sm text-[#FFEDD5]">Farm App</span></span>
          </Link>
          <div className="max-w-lg">
            <p className="mb-4 text-sm font-semibold uppercase text-[#FFEDD5]">Still ready for the field</p>
            <h1 className="text-6xl font-semibold leading-[1.02]">Work waits for no season.</h1>
            <p className="mt-5 max-w-md text-lg text-[#FFEDD5]">Reconnect when you can. Your downloaded PayAssure app is still here.</p>
          </div>
          <p className="text-sm font-medium text-[#FFEDD5]">PayAssure Farm</p>
        </div>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-6 sm:px-10">
        <div className="w-full max-w-[520px]">
          <Link href="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#F97316] text-white"><Sprout size={28} /></span>
            <span><b className="block text-lg">PayAssure</b><span className="block text-sm text-[#57534E]">Farm App</span></span>
          </Link>

          <div className="mb-7 grid h-20 w-20 place-items-center rounded-[22px] border border-[#FED7AA] bg-[#FFEDD5] text-[#C2410C]">
            <WifiOff size={38} strokeWidth={2.2} />
          </div>

          <p className="mb-2 text-sm font-semibold text-[#C2410C]">Connection unavailable</p>
          <h2 className="text-3xl font-semibold leading-[1.08] sm:text-4xl">You’re offline.</h2>
          <p className="mt-4 max-w-md text-base leading-7 text-[#57534E]">
            Check your mobile data or Wi-Fi, then try reconnecting. Any work saved on this device will remain ready.
          </p>

          <div className={`mt-7 flex items-center gap-3 rounded-[14px] border px-4 py-3 ${isOnline ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' : 'border-[#E7E5E4] bg-white text-[#57534E]'}`} aria-live="polite">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${isOnline ? 'bg-[#22C55E]' : 'bg-[#A8A29E]'}`} />
            <span className="text-sm font-semibold">{checking ? 'Checking connection…' : isOnline ? 'Connection restored' : 'Waiting for connection'}</span>
          </div>

          <button
            type="button"
            onClick={retryConnection}
            disabled={checking}
            className="tap-button mt-5 flex w-full items-center justify-center gap-2 bg-[#C2410C] text-white disabled:cursor-wait disabled:opacity-70"
          >
            <RefreshCw size={20} className={checking ? 'animate-spin' : ''} />
            {checking ? 'Checking…' : 'Try again'}
          </button>

          <Link href="/" className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-[14px] border border-[#D6D3D1] bg-white text-sm font-semibold text-[#1C1917]">
            <ArrowLeft size={18} />
            Back to app
          </Link>
        </div>
      </section>
    </main>
  );
}
