'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock3, Leaf, Search, Tractor, WalletCards } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import BottomTabBar from '@/components/BottomTabBar';
import SideNav from '@/components/SideNav';
import { useToast } from '@/components/ToastProvider';
import { StatusBadge } from '@/components/ui';
import AccountProfile from '@/components/AccountProfile';
import { formatMoney } from '@/lib/split';
import { apiFetch } from '@/lib/api/browser';
import type { CreateJobPaymentResult, Farmer, Job, PaymentStatusResult, RateCard, Tractor as TractorType } from '@/lib/types';

type DriverTab = 'new-job' | 'today' | 'profile';

const PAYMENT_ID_STORAGE_KEY = 'payassure.pending-payment-id';

function paymentStatusMessage(status: PaymentStatusResult | null) {
  if (!status) return '';
  const messages: Partial<Record<PaymentStatusResult['status'], string>> = {
    INITIATING: 'Starting M-Pesa payment...',
    PENDING: 'Check your phone and enter your M-Pesa PIN.',
    PROCESSING: 'Confirming your M-Pesa payment...',
    SUCCESS: 'Payment successful.',
    CANCELLED: 'Payment cancelled. You can try again.',
    TIMEOUT: 'The M-Pesa prompt expired. Please try again.',
  };
  return status.status === 'FAILED' ? (status.message || 'Payment failed. Please try again.') : messages[status.status] || status.message;
}

function createIdempotencyKey() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function DriverPage() {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<DriverTab>('new-job');

  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const syncTab = () => {
      const params = new URLSearchParams(window.location.search);
      const value = params.get('tab');
      const next = value === 'today' || value === 'profile' ? value : 'new-job';
      setTab(next);
      setConfirm(params.get('tab') === 'new-job' && params.get('modal') === 'confirm-job' && params.get('open') === 'true');
      if (!params.get('tab')) {
        params.set('tab', next);
        window.history.replaceState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
      }
    };
    syncTab();
    window.addEventListener('popstate', syncTab);
    return () => window.removeEventListener('popstate', syncTab);
  }, []);

  function navigateTab(next: DriverTab) {
    setTab(next); setConfirm(false);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', next);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function openConfirmModal() {
    setConfirm(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'new-job');
    params.set('modal', 'confirm-job');
    params.set('open', 'true');
    window.history.pushState({ modal: 'confirm-job', open: true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeConfirmModal() {
    setConfirm(false);
    const params = new URLSearchParams(window.location.search);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: 'new-job' }, '', `${window.location.pathname}?${params.toString()}`);
  }
  const [userName, setUserName] = useState('');
  const [username, setUsername] = useState('');
  const [driverId, setDriverId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [partyId, setPartyId] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [payoutNumber, setPayoutNumber] = useState('');
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [tractors, setTractors] = useState<TractorType[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [rate, setRate] = useState<RateCard | null>(null);
  const [search, setSearch] = useState('');
  const [farmerId, setFarmerId] = useState('');
  const [tractorId, setTractorId] = useState('');
  const [acres, setAcres] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentId, setPaymentId] = useState(() => (
    typeof window === 'undefined' ? '' : window.localStorage.getItem(PAYMENT_ID_STORAGE_KEY) || ''
  ));
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResult | null>(null);
  const [paymentPollingStopped, setPaymentPollingStopped] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    if (!paymentId) return;
    window.localStorage.setItem(PAYMENT_ID_STORAGE_KEY, paymentId);
  }, [paymentId]);

  useEffect(() => {
    if (!paymentId || paymentPollingStopped) return;
    let stopped = false;
    let timeoutId: number | undefined;
    const startedAt = Date.now();

    async function poll(delay = 2500) {
      if (stopped) return;
      if (Date.now() - startedAt >= 5 * 60 * 1000) {
        setPaymentPollingStopped(true);
        return;
      }
      try {
        const response = await apiFetch(`/api/payments/${encodeURIComponent(paymentId)}/status`);
        if (!response.ok) throw new Error('Status request failed');
        const next = await response.json() as PaymentStatusResult;
        setPaymentStatus(next);
        if (next.expiresAt && Date.now() >= new Date(next.expiresAt).getTime()) {
          setPaymentPollingStopped(true);
          return;
        }
        if (next.final) {
          stopped = true;
          return;
        }
        timeoutId = window.setTimeout(() => void poll(2500), 2500);
      } catch {
        timeoutId = window.setTimeout(() => void poll(Math.min(delay + 1000, 5000)), Math.min(delay + 1000, 5000));
      }
    }

    void poll();
    return () => {
      stopped = true;
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [paymentId, paymentPollingStopped]);

  useEffect(() => {
    if (!confirm) return;
    function onKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') closeConfirmModal(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirm]);

  useEffect(() => {
    apiFetch('/api/auth/me').then((response)=>response.ok?response.json():{} as Promise<{user?:{id:string;name:string;username?:string;phone?:string;email?:string;partyId?:string;nationalId?:string;payoutNumber?:string}}>).then((data)=>{if(data.user){setUserName(data.user.name);setUsername(data.user.username ?? '');setPhone(data.user.phone ?? '');setEmail(data.user.email ?? '');setNationalId(data.user.nationalId ?? '');setPayoutNumber(data.user.payoutNumber ?? '');setPartyId(data.user.partyId || data.user.id);setDriverId(data.user.partyId || data.user.id)}}).catch(()=>{});
  }, []);

  useEffect(() => {
    apiFetch(`/api/driver/farmers${search ? `?search=${encodeURIComponent(search)}` : ''}`).then((response)=>response.ok?response.json():{}).then((data: {farmers?:Farmer[]})=>setFarmers(data.farmers ?? [])).catch(()=>toast('Could not load farmers','error'));
  }, [search, toast]);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/driver/rate').then((response)=>response.ok?response.json():{}) as Promise<{rateCard?:RateCard}>,
      apiFetch('/api/driver/tractors').then((response)=>response.ok?response.json():{}) as Promise<{tractors?:TractorType[]}>,
      apiFetch('/api/driver/jobs').then((response)=>response.ok?response.json():{}) as Promise<{jobs?:Job[]}>,
    ]).then(([rateData, tractorData, jobData]) => {
      setRate(rateData.rateCard ?? null);
      setTractors(tractorData.tractors ?? []);
      setJobs(jobData.jobs ?? []);
      if (tractorData.tractors?.length) setTractorId(tractorData.tractors[0].id);
    }).catch(()=>toast('Could not load the work screen','error'));
  }, [toast]);

  const total = rate && Number(acres) > 0 ? Math.round(Number(acres) * rate.acresRate) : 0;
  const chosenFarmer = farmers.find((farmer)=>farmer.id === farmerId);
  const collected = jobs.filter((job)=>job.status === 'PAID' || job.status === 'SPLIT_COMPLETED').reduce((sum,job)=>sum+job.total,0);
  const acresToday = jobs.reduce((sum,job)=>sum+job.acres,0);
  const waitingJobs = jobs.filter((job)=>job.status === 'WAITING' || job.status === 'AWAITING_PAYMENT' || job.status === 'CREATED').length;
  const paymentBlocksNewJob = Boolean(
    paymentId && (!paymentStatus?.final || paymentStatus.status === 'SUCCESS'),
  );

  async function submitJob() {
    if (submitting) return;
    setSubmitting(true);
    const submitIdempotencyKey = idempotencyKey || createIdempotencyKey();
    setIdempotencyKey(submitIdempotencyKey);
    try {
      const response = await apiFetch('/api/driver/jobs', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({driverId,farmerPhone:chosenFarmer?.phone,acres:Number(acres),tractorId,idempotencyKey:submitIdempotencyKey}) });
      const data = await response.json() as CreateJobPaymentResult & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not prompt the farmer');
      closeConfirmModal();
      setJobs((current)=>[data.job,...current]);
      setPaymentPollingStopped(false);
      setPaymentStatus(null);
      setPaymentId(data.paymentId);
      setAcres('');
      setRemarks('');
      toast('Payment prompt sent', 'success');
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not prompt the farmer';
      toast(message, 'error');
    } finally { setSubmitting(false); }
  }

  function retryPayment() {
    setPaymentId('');
    window.localStorage.removeItem(PAYMENT_ID_STORAGE_KEY);
    setPaymentStatus(null);
    setPaymentPollingStopped(false);
    setIdempotencyKey(createIdempotencyKey());
  }

  function finishPayment() {
    retryPayment();
  }

  async function logout() {
    await apiFetch('/api/auth/logout', { method:'POST' });
    toast('Logged out successfully', 'success');
    router.push('/'); router.refresh();
  }

  return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="DRIVER" name={userName || 'Driver'} activeTab={tab} onNavigate={(value)=>navigateTab(value as DriverTab)} /><div className="min-w-0 flex-1"><AppHeader title={tab === 'new-job' ? 'New job' : tab === 'today' ? 'Today' : 'Profile'} actionLabel={tab === 'new-job' ? 'New job' : undefined} onAction={()=>document.getElementById('new-job')?.scrollIntoView({behavior:'smooth'})}/><main className="mx-auto min-h-dvh max-w-[1600px] px-4 py-6 pb-36 sm:px-6 lg:px-8 lg:pb-8">
    {tab === 'new-job' ? <>
      <section className="relative mb-6 overflow-hidden rounded-[16px] bg-gradient-to-r from-[#9A3412] to-[#C2410C] px-6 py-6 text-white sm:px-8 sm:py-6"><div className="absolute -right-16 -top-20 h-48 w-48 rotate-12 rounded-[32px] border-[18px] border-[#FDBA74]/20"/><div className="relative"><p className="text-sm font-semibold text-[#FFEDD5]">Good morning, {userName.split(' ')[0] || 'Driver'}</p><p className="mt-3 text-page-title font-semibold">{formatMoney(collected)}</p><p className="mt-2 text-base text-[#FFEDD5]">Collected today · {jobs.length} jobs</p></div></section>
      {paymentId && (
        <section role="status" className="mb-6 rounded-[14px] border border-[#FDBA74] bg-[#FFF8F1] p-4">
          <p className="font-semibold text-[#431407]">{paymentPollingStopped ? 'We are still confirming this payment. Please check your M-Pesa messages and do not pay again yet.' : paymentStatusMessage(paymentStatus)}</p>
          {paymentStatus?.receiptNumber && <p className="mt-1 text-sm text-[#57534E]">Receipt: {paymentStatus.receiptNumber}</p>}
          {paymentStatus?.final && paymentStatus.status === 'SUCCESS' && (
            <button type="button" onClick={finishPayment} className="tap-button mt-3 px-5 border border-[#C2410C] text-[#C2410C]">Done</button>
          )}
          {paymentStatus?.final && ['FAILED', 'CANCELLED', 'TIMEOUT'].includes(paymentStatus.status) && (
            <button type="button" onClick={retryPayment} className="tap-button mt-3 px-5 border border-[#C2410C] text-[#C2410C]">Retry payment</button>
          )}
        </section>
      )}
      <div className="mb-6 grid gap-3 sm:grid-cols-3"><section className="card p-5"><span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><Clock3/></span><p className="mt-5 text-sm font-semibold text-[#57534E]">Jobs today</p><p className="mt-1 text-2xl font-semibold">{jobs.length}</p></section><section className="card p-5"><span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><Leaf/></span><p className="mt-5 text-sm font-semibold text-[#57534E]">Acres today</p><p className="mt-1 text-2xl font-semibold">{acresToday}</p></section><section className="card p-5"><span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><WalletCards/></span><p className="mt-5 text-sm font-semibold text-[#57534E]">Waiting for payment</p><p className="mt-1 text-2xl font-semibold">{waitingJobs}</p></section></div>
      <div className="grid gap-3 lg:grid-cols-[1.25fr_.75fr]"><section id="new-job" className="card p-5 sm:p-6"><div className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><Leaf size={24}/></span><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#57534E]">New job</p><h1 className="text-2xl font-semibold">Record plowed acres</h1></div></div><div className="space-y-5">{tractors.length === 0 ? <div className="rounded-[12px] border border-[#FDBA74] bg-[#FFF8F1] p-5"><p className="font-semibold">No tractor assigned</p><p className="mt-2 text-base text-[#57534E]">Contact the tractor owner to be assigned to a tractor.</p></div> : <><div><label htmlFor="farmer-search" className="mb-2 block text-sm font-medium">Find farmer</label><div className="relative"><Search className="absolute left-4 top-4 text-[#57534E]" size={20}/><input id="farmer-search" className="field-input pl-12" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search name or phone"/><select aria-label="Choose farmer" className="field-input mt-2" value={farmerId} onChange={(event)=>setFarmerId(event.target.value)}><option value="">Choose a farmer</option>{farmers.map((farmer)=><option key={farmer.id} value={farmer.id}>{farmer.name} · {farmer.phone.slice(0,4)} *** {farmer.phone.slice(-3)}</option>)}</select></div></div><div className="grid gap-3 sm:grid-cols-2"><div><label htmlFor="acres" className="mb-2 block text-sm font-medium">Acres plowed</label><input id="acres" className="field-input" type="number" min="1" step="1" value={acres} onChange={(event)=>setAcres(event.target.value)} placeholder="2"/></div><div><label htmlFor="tractor" className="mb-2 block text-sm font-medium">Tractor</label><select id="tractor" className="field-input" value={tractorId} onChange={(event)=>setTractorId(event.target.value)}>{tractors.map((tractor)=><option key={tractor.id} value={tractor.id}>{tractor.registrationPlate} · {tractor.nickname}</option>)}</select></div></div><div><label htmlFor="remarks" className="mb-2 block text-sm font-medium">Remarks <span className="font-normal text-[#57534E]">(optional)</span></label><textarea id="remarks" className="field-input min-h-24 resize-y" value={remarks} onChange={(event)=>setRemarks(event.target.value)} placeholder="Field location or soil condition"/></div></>}<div className="flex items-end justify-between rounded-[12px] bg-[#FFEDD5] px-5 py-3"><div><p className="text-sm font-medium text-[#57534E]">Amount to pay</p><p className="mt-1 text-2xl font-semibold text-[#C2410C]">{formatMoney(total)}</p></div><p className="pb-1 text-sm font-medium text-[#57534E]">{rate ? `@ ${formatMoney(rate.acresRate)} / acre` : 'Loading rate...'}</p></div><button disabled={!farmerId || !tractorId || !driverId || Number(acres)<=0 || tractors.length===0 || paymentBlocksNewJob} onClick={openConfirmModal} className="tap-button hidden w-full bg-[#C2410C] px-5 text-white lg:block">Prompt farmer to pay</button></div></section><aside className="space-y-5"><section className="card p-5"><p className="text-sm font-medium text-[#57534E]">Collected today</p><p className="mt-2 text-2xl font-semibold text-[#C2410C]">{formatMoney(collected)}</p><p className="mt-4 text-sm font-medium text-[#57534E]">{jobs.length} jobs today</p></section><section className="card p-5"><h2 className="text-lg font-semibold">Today&apos;s jobs</h2>{jobs.length===0?<p className="mt-4 text-sm text-[#57534E]">No jobs yet today.</p>:<div className="mt-4 space-y-3">{jobs.slice(0,5).map((job)=><article key={job.id} className="border-b border-[#E7E5E4] pb-3"><div className="flex justify-between gap-3"><p className="font-medium">{job.farmerName || 'Farmer'}</p><p className="font-semibold text-[#C2410C]">{formatMoney(job.total)}</p></div><p className="mt-1 text-xs text-[#57534E]">{job.acres} acres · <StatusBadge status={job.status}/></p></article>)}</div>}</section></aside></div>
    </> : tab === 'today' ? <section className="card p-5 sm:p-5"><h1 className="text-2xl font-semibold">Today&apos;s jobs</h1>{jobs.length===0?<div className="py-16 text-center"><Tractor className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No jobs yet today</p></div>:<div className="mt-5 divide-y divide-[#E7E5E4]">{jobs.map((job)=><article key={job.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_auto]"><div><p className="font-semibold">{job.farmerName || 'Farmer'}</p><p className="mt-1 text-sm text-[#57534E]">{job.acres} acres · <StatusBadge status={job.status}/></p></div><p className="font-semibold text-[#C2410C]">{formatMoney(job.total)}</p></article>)}</div>}</section> : <><AccountProfile name={userName || 'Driver'} role="Driver" username={username} email={email} phone={phone} partyId={partyId} nationalId={nationalId} payoutNumber={payoutNumber} status="Active"/><button type="button" onClick={logout} className="tap-button mt-4 flex w-full max-w-xl items-center justify-center border border-[#B91C1C] px-5 text-[#B91C1C]">Log out</button></>}
  </main></div><div className="fixed inset-x-0 bottom-[72px] z-20 border-t border-[#E7E5E4] bg-white px-4 pb-3 pt-3 lg:hidden"><button disabled={tab !== 'new-job' || paymentBlocksNewJob || !farmerId || !tractorId || !driverId || Number(acres)<=0} onClick={openConfirmModal} className="tap-button w-full bg-[#C2410C] px-5 text-white disabled:opacity-50">Prompt farmer to pay · {formatMoney(total)}</button></div><BottomTabBar role="DRIVER" activeTab={tab} onNavigate={(value)=>navigateTab(value as DriverTab)} />
  {confirm&&<div className="fixed inset-0 z-40 flex items-end justify-center bg-[#431407]/50 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" onClick={closeConfirmModal}><div onClick={(event)=>event.stopPropagation()} className="w-full max-w-md rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><p className="text-sm font-semibold text-[#9A3412]">Check details</p><h2 className="mt-1 text-2xl font-semibold">Prompt this farmer?</h2><div className="mt-5 rounded-[12px] bg-[#FFF8F1] p-4"><p className="font-semibold">{chosenFarmer?.name}</p><p className="mt-1 text-sm text-[#57534E]">{chosenFarmer?.phone}</p><div className="mt-4 flex justify-between border-t border-[#E7E5E4] pt-4"><span>{acres} acres</span><b className="text-[#C2410C]">{formatMoney(total)}</b></div></div><div className="mt-5 grid grid-cols-2 gap-3"><button className="tap-button border border-[#D6D3D1] bg-white" onClick={closeConfirmModal}>Go back</button><button disabled={submitting} className="tap-button bg-[#C2410C] text-white disabled:opacity-60" onClick={submitJob}>{submitting?'Sending...':'Yes, prompt'}</button></div></div></div>}
</div>;
}
