import Link from 'next/link';
import { Compass, LogIn, Home, Sprout } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-dvh bg-[#FFF8F1] lg:grid lg:grid-cols-[minmax(320px,0.9fr)_minmax(480px,1.1fr)]">
      <section className="relative hidden min-h-dvh overflow-hidden bg-[#431407] lg:block">
        <div className="field-pattern absolute inset-0 opacity-55" />
        <div className="relative flex min-h-dvh flex-col justify-between p-12 text-white">
          <Link href="/" className="flex w-fit items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#F97316]"><Sprout size={28} /></span>
            <span><b className="block text-xl">PayAssure</b><span className="block text-sm text-[#FFEDD5]">Farm App</span></span>
          </Link>
          <div className="max-w-lg">
            <p className="mb-4 text-sm font-semibold uppercase text-[#FDBA74]">A path outside the field</p>
            <h1 className="text-6xl font-semibold leading-[1.02]">Let&apos;s get you back to work.</h1>
            <p className="mt-5 max-w-md text-lg text-[#FFEDD5]">This page is not available, moved, or not part of your current workspace.</p>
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

          <div className="relative mb-7 grid h-24 w-24 place-items-center rounded-[24px] border border-[#FDBA74] bg-[#FFEDD5] text-[#C2410C]">
            <Compass size={44} strokeWidth={2} />
            <span className="absolute -bottom-3 right-[-14px] rounded-full border-4 border-[#FFF8F1] bg-[#431407] px-3 py-1 text-sm font-semibold text-white">404</span>
          </div>

          <p className="mb-2 text-sm font-semibold uppercase tracking-[.12em] text-[#9A3412]">Page not found</p>
          <h2 className="text-3xl font-semibold leading-[1.08] sm:text-4xl">This route is not in the field.</h2>
          <p className="mt-4 max-w-md text-base leading-7 text-[#57534E]">The link may be outdated, or the page may have moved. Return home or sign in to continue.</p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link href="/" className="tap-button flex min-h-10 items-center justify-center gap-2 bg-[#C2410C] px-5 text-white"><Home size={20}/>Return home</Link>
            <Link href="/login" className="tap-button flex min-h-10 items-center justify-center gap-2 border border-[#D6D3D1] bg-white px-5 text-[#1C1917]"><LogIn size={20}/>Sign in</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
