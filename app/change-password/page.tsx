'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api/browser';

export default function ChangePasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError('');
    if (newPassword.length < 8) { setError('New password must be at least 8 characters.'); setLoading(false); return; }
    if (newPassword === currentPassword) { setError('New password must differ from the current password.'); setLoading(false); return; }
    if (newPassword !== confirmPassword) { setError('Password confirmation does not match.'); setLoading(false); return; }
    try {
      const response = await apiFetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not change password.');
      toast('Password changed successfully', 'success');
      router.push('/login?notice=password-changed');
      router.refresh();
    } catch (caught) { const message=caught instanceof Error ? caught.message : 'Could not change password.'; setError(message); toast(message, 'error'); }
    finally { setLoading(false); }
  }

  return <main className="min-h-dvh bg-[#FFF8F1] px-5 py-6 sm:px-10"><div className="mx-auto w-full max-w-[520px]"><Link href="/" className="flex items-center gap-2 text-sm font-semibold text-[#C2410C]"><ArrowLeft size={18}/>Back to app</Link><div className="card mt-8 p-5 sm:p-5"><span className="grid h-14 w-14 place-items-center rounded-[14px] bg-[#FFEDD5] text-[#C2410C]"><KeyRound size={28}/></span><p className="mt-6 text-sm font-semibold text-[#9A3412]">Account security</p><h1 className="mt-1 text-2xl font-semibold">Change password</h1><p className="mt-3 text-base leading-7 text-[#57534E]">Changing your password signs you out on every device.</p><form onSubmit={submit} className="mt-7 space-y-5"><div><label htmlFor="currentPassword" className="mb-2 block text-sm font-semibold">Current password</label><input id="currentPassword" type="password" autoComplete="current-password" className="field-input" value={currentPassword} onChange={(event)=>setCurrentPassword(event.target.value)} required/></div><div><label htmlFor="newPassword" className="mb-2 block text-sm font-semibold">New password</label><input id="newPassword" type="password" autoComplete="new-password" className="field-input" value={newPassword} onChange={(event)=>setNewPassword(event.target.value)} minLength={8} required/></div><div><label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold">Confirm new password</label><input id="confirmPassword" type="password" autoComplete="new-password" className="field-input" value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} minLength={8} required/></div>{error&&<p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{error}</p>}<button disabled={loading||!currentPassword||newPassword.length<8||newPassword!==confirmPassword} className="tap-button w-full bg-[#C2410C] text-white disabled:opacity-50">{loading?'Changing...':'Change password'}</button></form></div></div></main>;
}
