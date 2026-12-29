'use client';

import Link from 'next/link';
import { KeyRound, Mail, Phone, ShieldCheck, UserRound, WalletCards } from 'lucide-react';

export default function AccountProfile({ name, username, role, email, phone, partyId, nationalId, payoutNumber, status }: { name: string; username?: string; role: string; email?: string; phone?: string; partyId?: string; nationalId?: string; payoutNumber?: string; status?: string }) {
  const displayName = name.trim() || role;
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'PA';
  return <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]"><article className="card p-5"><div className="flex items-center gap-3"><span className="grid h-16 w-16 place-items-center rounded-full bg-[#FFEDD5] text-xl font-semibold text-[#C2410C]">{initials}</span><div><p className="text-xs font-semibold uppercase text-[#9A3412]">Account profile</p><h1 className="mt-1 text-xl font-semibold">{displayName}</h1></div></div><dl className="mt-6 grid gap-3 sm:grid-cols-2"><Detail icon={<UserRound size={18}/>} label="Username" value={username || 'Not provided'}/><Detail icon={<UserRound size={18}/>} label="Role" value={role}/><Detail icon={<ShieldCheck size={18}/>} label="Status" value={status || 'Active'}/><Detail icon={<Mail size={18}/>} label="Email" value={email || 'Not provided'}/><Detail icon={<Phone size={18}/>} label="Phone" value={phone || 'Not provided'}/><Detail icon={<Mail size={18}/>} label="Account ID" value={partyId || 'Not provided'}/>{nationalId&&<Detail icon={<UserRound size={18}/>} label="National ID" value={nationalId}/>} {payoutNumber&&<Detail icon={<WalletCards size={18}/>} label="M-Pesa payout" value={payoutNumber}/>}</dl></article><aside className="card h-fit p-5"><p className="text-sm font-semibold text-[#57534E]">Account security</p><p className="mt-2 text-sm leading-6 text-[#57534E]">Use a strong password and sign in again after changing it.</p><Link href="/change-password" className="tap-button mt-5 flex w-full items-center justify-center gap-2 bg-[#C2410C] px-4 text-white"><KeyRound size={18}/>Change password</Link></aside></section>;
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-[12px] border border-[#E7E5E4] p-4"><dt className="flex items-center gap-2 text-xs font-semibold uppercase text-[#57534E]">{icon}{label}</dt><dd className="mt-2 break-all font-semibold">{value}</dd></div>;
}
