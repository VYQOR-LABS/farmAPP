'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import BrandLockup from '@/components/BrandLockup';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api/browser';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError(''); setSent(false);
    try {
      const response = await apiFetch('/api/auth/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send reset email.');
      setSent(true); toast('Reset instructions submitted', 'success');
    } catch (caught) {
      const message=caught instanceof Error ? caught.message : 'Could not send reset email.'; setError(message); toast(message, 'error');
    } finally { setLoading(false); }
  }

  return <main className="min-h-dvh bg-[#FFF8F1] px-5 py-6 sm:px-10"><div className="mx-auto w-full max-w-[520px]"><div className="mb-8 flex justify-center"><BrandLockup tone="dark" size="large" /></div><Link href="/login" className="flex items-center gap-2 text-sm font-semibold text-[#C2410C]"><ArrowLeft size={18}/>Back to sign in</Link><div className="card mt-8 p-5 sm:p-5"><span className="grid h-14 w-14 place-items-center rounded-[14px] bg-[#FFEDD5] text-[#C2410C]"><Mail size={28}/></span><p className="mt-6 text-sm font-semibold text-[#9A3412]">Password recovery</p><h1 className="mt-1 text-2xl font-semibold">Forgot password?</h1><p className="mt-3 text-base leading-7 text-[#57534E]">Enter your email and we will send a reset code when your account is active.</p><form onSubmit={submit} className="mt-7 space-y-5"><div><label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label><input id="email" type="email" autoComplete="email" className="field-input" value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="name@example.com" required/></div>{sent&&<p role="status" className="rounded-[12px] border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#15803D]">If the account exists, a reset code has been sent.</p>}{error&&<p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{error}</p>}<button disabled={loading||!email} className="tap-button w-full bg-[#C2410C] text-white disabled:opacity-50">{loading?'Sending...':'Send reset code'}</button></form>{sent&&<Link href={`/reset-password?email=${encodeURIComponent(email)}`} className="mt-4 flex min-h-10 items-center justify-center rounded-[14px] border border-[#D6D3D1] font-semibold">Enter reset code</Link>}</div></div></main>;
}
