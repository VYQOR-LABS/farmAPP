'use client';

import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[18px] border border-[#E7E5E4] bg-white shadow-[0_8px_24px_rgba(28,25,23,.06)] ${className}`}>{children}</section>;
}

export function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return <Card className="min-h-36 p-5"><div className="flex h-full flex-col justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFEDD5] text-[#C2410C]">{icon}</span><div className="mt-5"><p className="text-xs font-medium uppercase text-[#57534E]">{label}</p><p className="mt-1 text-xl font-semibold text-[#1C1917]">{value}</p></div></div></Card>;
}

export function PrimaryButton({ children, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`min-h-10 rounded-[14px] bg-[#C2410C] px-5 text-base font-semibold text-white shadow-[0_8px_18px_rgba(194,65,12,.18)] transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`}>{children}</button>;
}

export function SecondaryButton({ children, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`min-h-10 rounded-[14px] border-2 border-[#C2410C] bg-white px-5 text-base font-semibold text-[#C2410C] transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`}>{children}</button>;
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const waiting = normalized.includes('WAIT') || normalized.includes('AWAIT') || normalized.includes('QUEUED') || normalized.includes('PROCESSING') || normalized.includes('SUBMITTED') || normalized.includes('PENDING') || normalized.includes('TIMEOUT');
  const failed = normalized.includes('FAIL') || normalized.includes('REJECT') || normalized.includes('SUSPEND') || normalized.includes('REVIEW') || normalized.includes('MISMATCH');
  const paid = normalized.includes('PAID') || normalized.includes('COMPLET') || normalized.includes('APPROV') || normalized.includes('ACTIVE') || normalized === 'SUCCESSFUL';
  const label = normalized === 'AWAITING_PAYMENT' ? 'Awaiting payment' : normalized === 'CREATED' ? 'Created' : normalized === 'REQUIRES_REVIEW' ? 'Needs review' : normalized === 'TIMEOUT' ? 'Timeout' : normalized === 'QUEUED' ? 'Queued' : normalized === 'PROCESSING' ? 'Processing' : normalized === 'SUBMITTED' ? 'Submitted' : waiting ? 'Waiting' : failed ? 'Failed' : paid ? 'Paid' : status.replaceAll('_', ' ');
  const style = normalized === 'REQUIRES_REVIEW' ? 'bg-[#FEE2E2] text-[#991B1B]' : normalized === 'TIMEOUT' ? 'bg-[#FEF3C7] text-[#854D0E]' : waiting ? 'bg-[#FEF3C7] text-[#854D0E]' : failed ? 'bg-[#FEE2E2] text-[#991B1B]' : paid ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#E7E5E4] text-[#57534E]';
  const dot = waiting ? '●' : failed ? '×' : '✓';
  return <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${style}`}><span aria-hidden="true">{dot}</span>{label}</span>;
}
