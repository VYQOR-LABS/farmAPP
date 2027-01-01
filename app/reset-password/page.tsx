'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound } from 'lucide-react';
import BrandLockup from '@/components/BrandLockup';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api/browser';

export default function ResetPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function resetPassword(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError(''); setSuccess(false);
    if (otp.length !== 6) { setError('Enter the six-digit reset code.'); setLoading(false); return; }
    if (newPassword.length < 8) { setError('New password must be at least 8 characters.'); setLoading(false); return; }
    try {
      const response = await apiFetch('/api/auth/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, otp, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not reset password.');
      setSuccess(true); toast('Password reset successfully', 'success');
    } catch (caught) { const message=caught instanceof Error ? caught.message : 'Could not reset password.'; setError(message); toast(message, 'error'); }
    finally { setLoading(false); }
  }

  return <main className="min-h-dvh bg-[#FFF8F1] px-5 py-6 sm:px-10"><div className="mx-auto w-full max-w-[520px]"><div className="mb-8 flex justify-center"><BrandLockup tone="dark" size="large" /></div><Link href="/login" className="flex items-center gap-2 text-sm font-semibold text-[#C2410C]"><ArrowLeft size={18}/>Back to sign in</Link><div className="card mt-8 p-5 sm:p-5"><span className="grid h-14 w-14 place-items-center rounded-[14px] bg-[#FFEDD5] text-[#C2410C]"><KeyRound size={28}/></span><p className="mt-6 text-sm font-semibold text-[#9A3412]">Password recovery</p><h1 className="mt-1 text-2xl font-semibold">Reset password</h1><form onSubmit={resetPassword} className="mt-7 space-y-5"><div><label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label><input id="email" type="email" className="field-input" value={email} onChange={(event)=>setEmail(event.target.value)} required/></div><div><label htmlFor="otp" className="mb-2 block text-sm font-semibold">Six-digit code</label><input id="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} className="field-input tracking-[.35em]" value={otp} onChange={(event)=>setOtp(event.target.value.replace(/\D/g,''))} required/></div><div><label htmlFor="newPassword" className="mb-2 block text-sm font-semibold">New password</label><div className="relative"><input id="newPassword" type={showPassword?'text':'password'} autoComplete="new-password" className="field-input pr-12" value={newPassword} onChange={(event)=>setNewPassword(event.target.value)} minLength={8} required/><button type="button" data-no-button-loading="true" onClick={()=>setShowPassword((value)=>!value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showPassword?'Hide new password':'Show new password'}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>{success&&<p role="status" className="rounded-[12px] border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#15803D]">Password reset successfully. Sign in with your new password.</p>}{error&&<p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{error}</p>}<button disabled={loading||!email||otp.length!==6||newPassword.length<8} className="tap-button w-full bg-[#C2410C] text-white disabled:opacity-50">{loading?'Resetting...':'Reset password'}</button></form>{success&&<Link href="/login" className="mt-4 flex min-h-10 items-center justify-center rounded-[14px] border border-[#D6D3D1] font-semibold">Go to sign in</Link>}</div></div></main>;
}
