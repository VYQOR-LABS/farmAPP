'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Sprout, Tractor, Users, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { apiFetch, clearClientSessionStorage, logoutAndStay } from '@/lib/api/browser';

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const sessionResponse = await window.fetch('/api/auth/current');
      if (!sessionResponse.ok || cancelled) return;
      const session = await sessionResponse.json() as { hasSession?: boolean };
      if (!session.hasSession) return;

      const meResponse = await window.fetch('/api/auth/me');
      if (cancelled) return;
      if (meResponse.ok) {
        const me = await meResponse.json() as { user?: { role?: 'DRIVER' | 'SACCO' | 'TRACTOR_OWNER'; mustChangePassword?: boolean } };
        const user = me.user;
        if (!user) return;
        if (user.mustChangePassword) {
          router.replace(`${user.role === 'DRIVER' ? '/driver' : user.role === 'SACCO' ? '/sacco' : '/owner'}?tab=profile&modal=change-password&open=true`);
        } else {
          router.replace(user.role === 'DRIVER' ? '/driver' : user.role === 'SACCO' ? '/sacco' : '/owner');
        }
        router.refresh();
        return;
      }

      const refreshResponse = await window.fetch('/api/auth/refresh', { method: 'POST' });
      if (cancelled) return;
      if (!refreshResponse.ok) {
        clearClientSessionStorage();
        await logoutAndStay();
        return;
      }

      const refreshedMe = await window.fetch('/api/auth/me');
      if (!refreshedMe.ok || cancelled) return;
      const me = await refreshedMe.json() as { user?: { role?: 'DRIVER' | 'SACCO' | 'TRACTOR_OWNER'; mustChangePassword?: boolean } };
      const user = me.user;
      if (!user) return;
      router.replace(user.mustChangePassword ? `${user.role === 'DRIVER' ? '/driver' : user.role === 'SACCO' ? '/sacco' : '/owner'}?tab=profile&modal=change-password&open=true` : user.role === 'DRIVER' ? '/driver' : user.role === 'SACCO' ? '/sacco' : '/owner');
      router.refresh();
    }

    void restoreSession();
    return () => { cancelled = true; };
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setEmailError('');
    setPasswordError('');
    setLoading(true);
    try {
      const response = await apiFetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) {
        const authError = data as { errorCode?: 'INVALID_EMAIL' | 'WRONG_PASSWORD' | 'ACCOUNT_INACTIVE'; message?: string };
        if (authError.errorCode === 'INVALID_EMAIL') {
          setEmailError(authError.message || 'Email address is invalid or not registered.');
        } else if (authError.errorCode === 'WRONG_PASSWORD') {
          setPasswordError(authError.message || 'Password is incorrect.');
        } else if (authError.errorCode === 'ACCOUNT_INACTIVE') {
          setError(authError.message || 'Account is inactive.');
        } else {
          setError(authError.message || 'Login failed.');
        }
        throw new Error(authError.message || 'Login failed');
      }
      toast(`Welcome back, ${data.user.name}`, 'success');
      router.push(data.user.mustChangePassword ? `${data.user.role === 'DRIVER' ? '/driver' : data.user.role === 'SACCO' ? '/sacco' : '/owner'}?tab=profile&modal=change-password&open=true` : data.user.role === 'DRIVER' ? '/driver' : data.user.role === 'SACCO' ? '/sacco' : '/owner');
      router.refresh();
    } catch (caught) {
      const message=caught instanceof Error ? caught.message : 'Login failed';
      if (!message) toast('Login failed', 'error');
    } finally { setLoading(false); }
  }

  return (
    <main className="min-h-dvh bg-[#FFF8F1] lg:grid lg:grid-cols-2">
      <section className="field-pattern hidden min-h-dvh flex-col justify-between p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#F97316]"><Sprout size={28}/></span><span><b className="block text-xl">PayAssure</b><span className="text-sm text-[#FFEDD5]">Farm App</span></span></Link>
        <div className="max-w-xl"><p className="mb-4 text-sm font-semibold uppercase text-[#FFEDD5]">From plowed acres to payment</p><h1 className="text-6xl font-semibold leading-[1.02]">Every acre accounted for.</h1><p className="mt-5 max-w-lg text-lg text-[#FFEDD5]">Simple field work, clear earnings, and fast farmer payments in one place.</p></div>
        <div className="flex gap-8 text-sm font-medium text-[#FFEDD5]"><span className="flex items-center gap-2"><Tractor size={18}/> Tractors</span><span className="flex items-center gap-2"><Users size={18}/> Saccos</span><span className="flex items-center gap-2"><ShieldCheck size={18}/> Secure</span></div>
      </section>
      <section className="flex min-h-dvh items-center px-5 py-6 sm:px-10 lg:px-[6vw]"><div className="w-full max-w-[520px] lg:mx-auto">
        <div className="mb-8 flex items-center gap-3 lg:hidden"><span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#F97316]"><Sprout size={28}/></span><div><b className="block">PayAssure</b><span className="text-sm text-[#57534E]">Farm App</span></div></div>
        <p className="mb-2 text-sm font-semibold text-[#C2410C]">Welcome back</p><h2 className="text-page-title font-semibold leading-tight">Sign in to work</h2>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label>
            <input id="email" type="email" inputMode="email" autoComplete="email" className={`field-input ${emailError ? 'border-[#DC2626]' : ''}`} placeholder="name@example.com" value={email} onChange={(e)=>{setEmail(e.target.value);setEmailError('');setError('');}} aria-invalid={Boolean(emailError)} aria-describedby={emailError ? 'email-error' : undefined} required/>
            {emailError && <p id="email-error" role="alert" className="mt-2 text-sm font-semibold text-[#B91C1C]">{emailError}</p>}
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
            <div className="relative">
              <input id="password" autoComplete="current-password" className={`field-input pr-14 ${passwordError ? 'border-[#DC2626]' : ''}`} type={showPassword?'text':'password'} placeholder="Enter password" value={password} onChange={(e)=>{setPassword(e.target.value);setPasswordError('');setError('');}} aria-invalid={Boolean(passwordError)} aria-describedby={passwordError ? 'password-error' : undefined} required/>
              <button type="button" data-no-button-loading="true" aria-label={showPassword?'Hide password':'Show password'} className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-xl text-[#57534E]" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={20}/>:<Eye size={20}/>}</button>
            </div>
            {passwordError && <p id="password-error" role="alert" className="mt-2 text-sm font-semibold text-[#B91C1C]">{passwordError}</p>}
          </div>
          {error&&<p role="alert" className="rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#DC2626]">{error}</p>}
          <button disabled={loading||!email||!password} className="tap-button flex w-full items-center justify-center gap-2 bg-[#C2410C] text-white disabled:opacity-50">{loading?'Signing in...':'Sign in'}<ArrowRight size={20}/></button>
        </form>
        <div className="mt-5 flex items-center justify-between gap-3 text-sm font-semibold text-[#C2410C]"><Link href="/forgot-password">Forgot password?</Link><Link href="/register">Register account</Link></div>
      </div></section>
    </main>
  );
}
