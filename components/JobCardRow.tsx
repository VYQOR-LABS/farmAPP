'use client';

import { StatusBadge } from '@/components/ui';
import { formatMoney } from '@/lib/split';
import type { Job } from '@/lib/types';

export default function JobCardRow({
  job,
  amountLabel,
  amount,
  onClick,
}: {
  job: Job;
  amountLabel: string;
  amount: number;
  onClick?: () => void;
}) {
  const date = new Date(job.createdAt);
  const registered = Number.isNaN(date.getTime())
    ? { date: 'Date unavailable', time: 'Time unavailable' }
    : {
        date: date.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
        time: date.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }),
      };

  const content = (
    <>
      <div className="col-span-2 sm:col-span-1">
        <p className="font-semibold">{job.farmerName || 'Farmer'}</p>
        <p className="mt-1 text-xs text-[#A8A29E]">Job #{job.id}</p>
      </div>
      <div className="col-span-2 grid grid-cols-2 gap-x-4 gap-y-4 sm:contents">
        <div>
          <p className="text-xs text-[#57534E] sm:hidden">Acres</p>
          <p className="mt-1 font-semibold">{job.acres} acres</p>
        </div>
        <div>
          <p className="text-xs text-[#57534E] sm:hidden">Status</p>
          <div className="mt-1"><StatusBadge status={job.status}/></div>
        </div>
        <div>
          <p className="text-xs text-[#57534E] sm:hidden">{amountLabel}</p>
          <p className="mt-1 font-semibold text-[#C2410C]">{formatMoney(amount)}</p>
        </div>
        <div>
          <p className="text-xs text-[#57534E] sm:hidden">Registered</p>
          <p className="mt-1 text-sm font-semibold">{registered.date}</p>
          <p className="mt-1 text-xs text-[#57534E]">{registered.time}</p>
        </div>
      </div>
    </>
  );

  return onClick ? (
    <button type="button" onClick={onClick} className="grid w-full gap-4 py-4 text-left sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] sm:items-center" aria-label={`View job details for ${job.farmerName || 'Farmer'}`}>
      {content}
    </button>
  ) : (
    <article className="grid gap-4 py-4 sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] sm:items-center">
      {content}
    </article>
  );
}
