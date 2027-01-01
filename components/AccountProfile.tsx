'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Mail, Phone, ShieldCheck, UserRound, WalletCards } from 'lucide-react';
import { apiFetch } from '@/lib/api/browser';
import { useToast } from '@/components/ToastProvider';
import InstallPrompt from '@/components/InstallPrompt';

export default function AccountProfile({ name, username, role, email, phone, partyId, nationalId, payoutNumber, status }: { name: string; username?: string; role: string; email?: string; phone?: string; partyId?: string; nationalId?: string; payoutNumber?: string; status?: string }) {
  const displayName = name.trim() || role;
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'PA';
  const router = useRouter();
  const toast = useToast();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const syncPasswordModal = () => {
      const params = new URLSearchParams(window.location.search);
      setPasswordOpen(params.get('tab') === 'profile' && params.get('modal') === 'change-password' && params.get('open') === 'true');
    };
    syncPasswordModal();
    window.addEventListener('popstate', syncPasswordModal);
    return () => window.removeEventListener('popstate', syncPasswordModal);
  }, []);

  useEffect(() => {
    if (!passwordOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closePasswordModal();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [passwordOpen]);

  function openPasswordModal() {
    setPasswordOpen(true);
    setError('');
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'profile');
    params.set('modal', 'change-password');
    params.set('open', 'true');
    window.history.pushState({ tab: 'profile', modal: 'change-password', open: true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closePasswordModal() {
    setPasswordOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setError('');
    const params = new URLSearchParams(window.location.search);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: 'profile' }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (newPassword.length < 8) { setError('New password must be at least 8 characters.'); return; }
    if (newPassword === currentPassword) { setError('New password must differ from the current password.'); return; }
    if (newPassword !== confirmPassword) { setError('Password confirmation does not match.'); return; }
    setLoading(true);
    try {
      const response = await apiFetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not change password.');
      toast('Password changed successfully', 'success');
      closePasswordModal();
      router.push('/login?notice=password-changed');
      router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not change password.';
      setError(message);
      toast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="card p-5">
          <div className="flex items-center gap-3"><span className="grid h-16 w-16 place-items-center rounded-full bg-[#FFEDD5] text-xl font-semibold text-[#C2410C]">{initials}</span><div><p className="text-xs font-semibold uppercase text-[#9A3412]">Account profile</p><h1 className="mt-1 text-xl font-semibold">{displayName}</h1></div></div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2"><Detail icon={<UserRound size={18}/>} label="Username" value={username || 'Not provided'}/><Detail icon={<UserRound size={18}/>} label="Role" value={role}/><Detail icon={<ShieldCheck size={18}/>} label="Status" value={status || 'Active'}/><Detail icon={<Mail size={18}/>} label="Email" value={email || 'Not provided'}/><Detail icon={<Phone size={18}/>} label="Phone" value={phone || 'Not provided'}/><Detail icon={<Mail size={18}/>} label="Account ID" value={partyId || 'Not provided'}/>{nationalId&&<Detail icon={<UserRound size={18}/>} label="National ID" value={nationalId}/>} {payoutNumber&&<Detail icon={<WalletCards size={18}/>} label="M-Pesa payout" value={payoutNumber}/>}</dl>
        </article>
        <aside className="card h-fit p-5"><p className="text-sm font-semibold text-[#57534E]">Account security</p><p className="mt-2 text-sm leading-6 text-[#57534E]">Use a strong password and sign in again after changing it.</p><button type="button" onClick={openPasswordModal} className="tap-button mt-5 flex w-full items-center justify-center gap-2 bg-[#C2410C] px-4 text-white"><KeyRound size={18}/>Change password</button></aside>
      </section>
      <InstallPrompt />
      {passwordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#431407]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="change-password-title" onClick={closePasswordModal}>
          <div onClick={(event)=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[16px] bg-white p-5">
            <div className="flex items-start justify-between gap-3"><div><span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><KeyRound size={24}/></span><p className="mt-4 text-sm font-semibold text-[#9A3412]">Account security</p><h2 id="change-password-title" className="mt-1 text-xl font-semibold">Change password</h2></div><button type="button" onClick={closePasswordModal} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#D6D3D1] text-lg" aria-label="Close change password">×</button></div>
            <p className="mt-3 text-sm leading-6 text-[#57534E]">Changing your password signs you out on every device.</p>
            <form onSubmit={submitPassword} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold">Current password<div className="relative mt-2"><input type={showCurrentPassword?'text':'password'} autoComplete="current-password" className="field-input pr-12" value={currentPassword} onChange={(event)=>setCurrentPassword(event.target.value)} required/><button type="button" data-no-button-loading="true" onClick={()=>setShowCurrentPassword((value)=>!value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showCurrentPassword?'Hide current password':'Show current password'}>{showCurrentPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
              <label className="block text-sm font-semibold">New password<div className="relative mt-2"><input type={showNewPassword?'text':'password'} autoComplete="new-password" className="field-input pr-12" value={newPassword} onChange={(event)=>setNewPassword(event.target.value)} minLength={8} required/><button type="button" data-no-button-loading="true" onClick={()=>setShowNewPassword((value)=>!value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showNewPassword?'Hide new password':'Show new password'}>{showNewPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
              <label className="block text-sm font-semibold">Confirm new password<div className="relative mt-2"><input type={showConfirmPassword?'text':'password'} autoComplete="new-password" className="field-input pr-12" value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} minLength={8} required/><button type="button" data-no-button-loading="true" onClick={()=>setShowConfirmPassword((value)=>!value)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#57534E]" aria-label={showConfirmPassword?'Hide confirmed password':'Show confirmed password'}>{showConfirmPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
              {error&&<p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{error}</p>}
              <button disabled={loading||!currentPassword||newPassword.length<8||newPassword!==confirmPassword} className="tap-button w-full bg-[#C2410C] text-white disabled:opacity-50">{loading?'Changing...':'Change password'}</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-[12px] border border-[#E7E5E4] p-4"><dt className="flex items-center gap-2 text-xs font-semibold uppercase text-[#57534E]">{icon}{label}</dt><dd className="mt-2 break-all font-semibold">{value}</dd></div>;
}
