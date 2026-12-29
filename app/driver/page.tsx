'use client';

import { useEffect, useState } from 'react';
import { Check, Leaf, Phone, Search, Tractor, WalletCards, X } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import BottomTabBar from '@/components/BottomTabBar';
import SideNav from '@/components/SideNav';
import { useToast } from '@/components/ToastProvider';
import { StatusBadge } from '@/components/ui';
import AccountProfile from '@/components/AccountProfile';
import { formatMoney } from '@/lib/split';
import { apiFetch, logoutToLogin } from '@/lib/api/browser';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import PaymentStatusModal from '@/components/PaymentStatusModal';
import { getPaymentOutcome } from '@/lib/payment-outcome';
import type { CreateJobPaymentResult, Farmer, Job, RateCard, Tractor as TractorType } from '@/lib/types';

type DriverTab = 'new-job' | 'today' | 'profile';

const PAYMENT_ID_STORAGE_KEY = 'payassure.pending-payment-id';

function createIdempotencyKey() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function DriverPage() {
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
    setPromptPhone('');
    setPromptPhoneError('');
    setFarmerMenuOpen(false);
    setConfirm(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'new-job');
    params.set('modal', 'confirm-job');
    params.set('open', 'true');
    window.history.pushState({ modal: 'confirm-job', open: true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeConfirmModal() {
    setConfirm(false);
    setPromptPhone('');
    setPromptPhoneError('');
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
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [jobDetailsOpen, setJobDetailsOpen] = useState(false);
  const [jobDetailsLoading, setJobDetailsLoading] = useState(false);
  const [jobDetailsError, setJobDetailsError] = useState('');
  const [rate, setRate] = useState<RateCard | null>(null);
  const [search, setSearch] = useState('');
  const [farmerId, setFarmerId] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [farmerMenuOpen, setFarmerMenuOpen] = useState(false);
  const [tractorId, setTractorId] = useState('');
  const [acres, setAcres] = useState('');
  const [remarks, setRemarks] = useState('');
  const [promptPhone, setPromptPhone] = useState('');
  const [promptPhoneError, setPromptPhoneError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentId, setPaymentId] = useState(() => (
    typeof window === 'undefined' ? '' : window.sessionStorage.getItem(PAYMENT_ID_STORAGE_KEY) || ''
  ));
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [statusModalOpen, setStatusModalOpen] = useState(() => (
    typeof window !== 'undefined' && Boolean(window.sessionStorage.getItem(PAYMENT_ID_STORAGE_KEY))
  ));
  const [statusPhone, setStatusPhone] = useState(() => (
    typeof window === 'undefined' ? '' : window.sessionStorage.getItem('payassure.pending-payment-phone') || ''
  ));
  const [statusAmount, setStatusAmount] = useState(() => (
    typeof window === 'undefined' ? 0 : Number(window.sessionStorage.getItem('payassure.pending-payment-amount') || 0)
  ));
  const paymentStatusHook = usePaymentStatus(paymentId || null);
  const latestPaymentOutcome = getPaymentOutcome(paymentStatusHook.events);

  useEffect(() => {
    if (!paymentId || !paymentStatusHook.final) return;

    let stopped = false;
    const refreshJobsFromDatabase = async () => {
      try {
        await fetch(`/api/payments/${encodeURIComponent(paymentId)}/replay`, { cache: 'no-store' });
        const response = await apiFetch('/api/driver/jobs', { cache: 'no-store' });
        if (!response.ok || stopped) return;
        const body = await response.json() as { jobs?: Job[] };
        if (!stopped) setJobs(body.jobs ?? []);
        window.sessionStorage.removeItem('payassure.latest-payment-status');
      } catch {
        // The terminal event remains visible even if a database refresh is temporarily unavailable.
      }
    };

    void refreshJobsFromDatabase();
    const retryTimer = window.setTimeout(() => {
      void refreshJobsFromDatabase();
    }, 1500);

    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
    };
  }, [paymentId, paymentStatusHook.final]);

  useEffect(() => {
    if (!paymentId) return;
    window.sessionStorage.setItem(PAYMENT_ID_STORAGE_KEY, paymentId);
  }, [paymentId]);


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
  const chosenFarmer = selectedFarmer || farmers.find((farmer)=>farmer.id === farmerId) || null;
  const collected = jobs.filter((job)=>job.status === 'PAID' || job.status === 'SPLIT_COMPLETED').reduce((sum,job)=>sum+job.total,0);
  const acresToday = jobs.reduce((sum,job)=>sum+job.acres,0);
  const waitingJobs = jobs.filter((job)=>job.status === 'WAITING' || job.status === 'AWAITING_PAYMENT' || job.status === 'CREATED').length;
  const paymentBlocksNewJob = Boolean(
    paymentId && (!paymentStatusHook.final || !['COMPLETED', 'SUCCESS'].includes(paymentStatusHook.event?.status || '')),
  );

  function missingPromptFields() {
    if (tab !== 'new-job') return 'Open the New job tab before prompting payment.';
    if (tractors.length === 0) return 'Assign a tractor before prompting payment.';
    if (!farmerId) return 'Select a farmer before prompting payment.';
    if (!tractorId) return 'Select a tractor before prompting payment.';
    if (!driverId) return 'Your driver profile is still loading. Try again shortly.';
    if (!acres || Number(acres) <= 0) return 'Enter the number of acres plowed.';
    if (!Number.isInteger(Number(acres))) return 'Acres must be a whole number.';
    if (paymentBlocksNewJob) return 'A payment is already in progress. Wait for it to finish.';
    return '';
  }

  function handlePromptClick() {
    const missing = missingPromptFields();
    if (missing) {
      setFormError(missing);
      toast(missing, 'error');
      return;
    }
    setFormError('');
    openConfirmModal();
  }

  async function submitJob() {
    if (submitting) return;
    const overridePhone = promptPhone.trim();
    if (overridePhone) {
      const digits = overridePhone.replace(/[^\d]/g, '');
      if (!/^\+?\d{9,15}$/.test(overridePhone.replace(/[\s()-]/g, '')) || digits.length < 9 || digits.length > 15) {
        setPromptPhoneError('Enter a valid mobile number, or leave this blank to use the registered number.');
        return;
      }
    }
    const farmerPhone = overridePhone || chosenFarmer?.phone;
    if (!farmerPhone) {
      toast('Choose a farmer before prompting payment', 'error');
      return;
    }
    setStatusPhone(farmerPhone);
    window.sessionStorage.setItem('payassure.pending-payment-phone', farmerPhone);
    setStatusAmount(total);
    setStatusModalOpen(true);
    closeConfirmModal();
    setSubmitting(true);
    const submitIdempotencyKey = idempotencyKey || createIdempotencyKey();
    setIdempotencyKey(submitIdempotencyKey);
    try {
      const response = await apiFetch('/api/driver/jobs', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({driverId,farmerPhone,acres:Number(acres),tractorId,idempotencyKey:submitIdempotencyKey}) });
      const data = await response.json() as CreateJobPaymentResult & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not prompt the farmer');
      setJobs((current)=>[data.job,...current]);
      setPaymentId(data.paymentId);
      window.sessionStorage.setItem(PAYMENT_ID_STORAGE_KEY, data.paymentId);
      window.sessionStorage.setItem('payassure.pending-payment-amount', String(total));
      setAcres('');
      setRemarks('');
      toast('Payment prompt sent', 'success');
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not prompt the farmer';
      setStatusModalOpen(false);
      toast(message, 'error');
    } finally { setSubmitting(false); }
  }

  function retryPayment() {
    setPaymentId('');
    window.sessionStorage.removeItem(PAYMENT_ID_STORAGE_KEY);
    window.sessionStorage.removeItem('payassure.pending-payment-amount');
    window.sessionStorage.removeItem('payassure.pending-payment-phone');
    setStatusModalOpen(false);
    setIdempotencyKey(createIdempotencyKey());
  }

  function finishPayment() {
    retryPayment();
  }

  function closeFinalPayment() {
    retryPayment();
  }

  function closePaymentStatusModal() {
    setStatusModalOpen(false);
  }

  function tryAgainPayment() {
    retryPayment();
  }

  async function openJobDetails(job: Job) {
    setSelectedJob(job);
    setJobDetailsOpen(true);
    setJobDetailsLoading(true);
    setJobDetailsError('');
    try {
      const response = await apiFetch(`/api/driver/jobs/${encodeURIComponent(job.id)}`, { cache: 'no-store' });
      const body = await response.json() as { job?: Job; error?: string };
      if (!response.ok || !body.job) throw new Error(body.error || 'Could not load job details.');
      setSelectedJob(body.job);
      setJobs((current) => current.map((item) => item.id === body.job?.id ? body.job : item));
    } catch (caught) {
      setJobDetailsError(caught instanceof Error ? caught.message : 'Could not load job details.');
    } finally {
      setJobDetailsLoading(false);
    }
  }

  function closeJobDetails() {
    setJobDetailsOpen(false);
    setSelectedJob(null);
    setJobDetailsError('');
  }

  async function logout() {
    await logoutToLogin();
  }

  return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="DRIVER" name={userName || 'Driver'} activeTab={tab} onNavigate={(value)=>navigateTab(value as DriverTab)} /><div className="min-w-0 flex-1"><AppHeader title={tab === 'new-job' ? 'New job' : tab === 'today' ? 'Today' : 'Profile'} actionLabel={tab === 'new-job' ? 'New job' : undefined} onAction={()=>document.getElementById('new-job')?.scrollIntoView({behavior:'smooth'})}/><main className="mx-auto min-h-dvh max-w-[1600px] px-4 py-6 pb-36 sm:px-6 lg:px-8 lg:pb-8">
    {tab === 'new-job' ? <>
      <section className="relative mb-6 overflow-hidden rounded-[16px] bg-gradient-to-r from-[#9A3412] to-[#C2410C] px-6 py-6 text-white sm:px-8 sm:py-6"><div className="absolute -right-16 -top-20 h-48 w-48 rotate-12 rounded-[32px] border-[18px] border-[#FDBA74]/20"/><div className="relative"><p className="text-sm font-semibold text-[#FFEDD5]">Good morning, {userName.split(' ')[0] || 'Driver'}</p><p className="mt-3 text-page-title font-semibold">{formatMoney(collected)}</p><p className="mt-2 text-base text-[#FFEDD5]">Collected today · {jobs.length} jobs</p></div></section>
      {paymentId && (
        <button
          type="button"
          onClick={()=>setStatusModalOpen(true)}
          className="mb-6 flex w-full items-center gap-3 rounded-[14px] border border-[#FDBA74] bg-[#FFF8F1] p-4 text-left shadow-sm"
        >
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${!paymentId ? 'bg-[#57534E] text-white' : latestPaymentOutcome.dotMode === 'completed' ? 'bg-[#15803D] text-white' : latestPaymentOutcome.dotMode === 'failed' ? 'bg-[#B91C1C] text-white' : latestPaymentOutcome.dotMode === 'neutral' ? 'bg-[#F59E0B] text-white' : 'bg-[#C2410C] text-white'}`}>
            {!paymentId
              ? <Check size={20}/>
              : latestPaymentOutcome.dotMode === 'completed'
              ? <Check size={20}/>
              : latestPaymentOutcome.dotMode === 'failed'
                ? <X size={20}/>
                : latestPaymentOutcome.dotMode === 'neutral'
                  ? <span className="h-3 w-3 rounded-full bg-white"/>
                  : <span className="h-3 w-3 animate-pulse rounded-full bg-white motion-reduce:animate-none"/>}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#9A3412]">Payment status</span>
            <span className="mt-1 block text-sm font-semibold text-[#431407]">{latestPaymentOutcome.statusLine}</span>
          </span>
          {paymentId && <span className="text-xs font-semibold text-[#C2410C]">View</span>}
        </button>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <section className="card p-4 sm:p-5">
          <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><Leaf/></span>
          <p className="mt-4 text-sm font-semibold text-[#57534E]">Acres today</p>
          <p className="mt-1 text-2xl font-semibold">{acresToday}</p>
        </section>
        <section className="card p-4 sm:p-5">
          <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><WalletCards/></span>
          <p className="mt-4 text-sm font-semibold text-[#57534E]">Waiting for payment</p>
          <p className="mt-1 text-2xl font-semibold">{waitingJobs}</p>
        </section>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.25fr_.75fr]">
        <section id="new-job" className="card p-5 sm:p-6">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]"><Leaf size={24}/></span>
            <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#57534E]">New job</p><h1 className="text-2xl font-semibold">Record plowed acres</h1></div>
          </div>
          <div className="space-y-5">
            {tractors.length === 0 ? (
              <div className="rounded-[12px] border border-[#FDBA74] bg-[#FFF8F1] p-5">
                <p className="font-semibold">No tractor assigned</p>
                <p className="mt-2 text-base text-[#57534E]">Contact the tractor owner to be assigned to a tractor.</p>
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="farmer-search" className="mb-2 block text-sm font-medium">Find farmer</label>
                  <div className="relative">
                    {chosenFarmer ? (
                      <div className="flex items-center gap-3 rounded-[14px] border border-[#FDBA74] bg-[#FFF8F1] p-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#C2410C] text-sm font-semibold text-white">
                          {chosenFarmer.name.split(/\s+/).map((part)=>part[0]).join('').slice(0,2).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{chosenFarmer.name}</p>
                          <p className="mt-0.5 text-sm text-[#57534E]">{chosenFarmer.phone}</p>
                        </div>
                        <button type="button" aria-label="Clear selected farmer" onClick={()=>{setSelectedFarmer(null);setFarmerId('');setSearch('');setFormError('');}} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#57534E] hover:bg-[#FFEDD5]"><X size={18}/></button>
                      </div>
                    ) : (
                      <>
                        <Search className="absolute right-4 top-4 z-10 text-[#57534E]" size={20}/>
                        <input
                          id="farmer-search"
                          className="field-input pr-12"
                          value={search}
                          onFocus={()=>setFarmerMenuOpen(true)}
                          onBlur={()=>window.setTimeout(()=>setFarmerMenuOpen(false), 150)}
                          onChange={(event)=>{
                            setSearch(event.target.value);
                            setFarmerId('');
                            setFormError('');
                            setFarmerMenuOpen(true);
                          }}
                          placeholder="Search name or phone"
                          autoComplete="off"
                        />
                        {farmerMenuOpen && (
                          <div className="absolute inset-x-0 top-[52px] z-30 max-h-56 overflow-y-auto rounded-[14px] border border-[#E7E5E4] bg-white p-1 shadow-xl">
                            {farmers.length === 0 ? (
                              <p className="px-3 py-4 text-sm text-[#57534E]">No farmers found. Try another name or phone number.</p>
                            ) : farmers.map((farmer)=>(
                              <button
                                disabled={paymentBlocksNewJob}
                                type="button"
                                key={farmer.id}
                                onPointerDown={(event)=>event.preventDefault()}
                                onMouseDown={(event)=>event.preventDefault()}
                                onClick={()=>{
                                  setSelectedFarmer(farmer);
                                  setFarmerId(farmer.id);
                                  setSearch(farmer.name);
                                  setFarmerMenuOpen(false);
                                  setFormError('');
                                }}
                                className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left hover:bg-[#FFF8F1]"
                              >
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#FFEDD5] text-xs font-semibold text-[#C2410C]">{farmer.name.split(/\s+/).map((part)=>part[0]).join('').slice(0,2).toUpperCase()}</span>
                                <span className="min-w-0 flex-1"><b className="block truncate text-sm">{farmer.name}</b><span className="block text-xs text-[#57534E]">{farmer.phone}</span></span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label htmlFor="acres" className="mb-2 block text-sm font-medium">Acres plowed</label><input id="acres" className="field-input" type="number" min="1" step="1" value={acres} onChange={(event)=>{setAcres(event.target.value);setFormError('');}} placeholder="2"/></div>
                  <div><label htmlFor="tractor" className="mb-2 block text-sm font-medium">Tractor</label><select id="tractor" className="field-input" value={tractorId} onChange={(event)=>{setTractorId(event.target.value);setFormError('');}}>{tractors.map((tractor)=><option key={tractor.id} value={tractor.id}>{tractor.registrationPlate} · {tractor.nickname}</option>)}</select></div>
                </div>
                <div><label htmlFor="remarks" className="mb-2 block text-sm font-medium">Remarks <span className="font-normal text-[#57534E]">(optional)</span></label><textarea id="remarks" className="field-input min-h-24 resize-y" value={remarks} onChange={(event)=>setRemarks(event.target.value)} placeholder="Field location or soil condition"/></div>
              </>
            )}
            <div className="flex items-end justify-between rounded-[12px] bg-[#FFEDD5] px-5 py-3">
              <div><p className="text-sm font-medium text-[#57534E]">Amount to pay</p><p className="mt-1 text-2xl font-semibold text-[#C2410C]">{formatMoney(total)}</p></div>
              <p className="pb-1 text-sm font-medium text-[#57534E]">{rate ? `@ ${formatMoney(rate.acresRate)} / acre` : 'Loading rate...'}</p>
            </div>
            {formError && <p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{formError}</p>}
            <button disabled={paymentBlocksNewJob} aria-describedby={paymentBlocksNewJob ? 'payment-in-progress' : undefined} onClick={handlePromptClick} className={`tap-button hidden w-full px-5 text-white lg:block ${paymentBlocksNewJob ? 'cursor-not-allowed bg-[#B45309]/55' : 'bg-[#C2410C]'}`}>Prompt farmer to pay</button>
            <div className="sticky bottom-0 -mx-5 border-t border-[#E7E5E4] bg-white px-5 pt-3 pb-1 sm:-mx-6 sm:px-6 lg:hidden">
              <button
                aria-disabled={paymentBlocksNewJob || !farmerId || !tractorId || !driverId || Number(acres)<=0}
                onClick={handlePromptClick}
                className={`tap-button w-full px-5 text-white ${paymentBlocksNewJob || !farmerId || !tractorId || !driverId || Number(acres)<=0 ? 'cursor-not-allowed bg-[#B45309]/55' : 'bg-[#C2410C]'}`}
              >
                Prompt farmer to pay · {formatMoney(total)}
              </button>
            </div>
            {paymentBlocksNewJob && <p id="payment-in-progress" className="text-center text-xs text-[#57534E]">A payment is already in progress.</p>}
          </div>
        </section>
        <aside className="space-y-5">
          <section className="card p-5"><h2 className="text-lg font-semibold">Today&apos;s jobs</h2>{jobs.length===0?<p className="mt-4 text-sm text-[#57534E]">No jobs yet today.</p>:<div className="mt-4 space-y-3">{jobs.slice(0,5).map((job)=><article key={job.id} className="border-b border-[#E7E5E4] pb-3"><div className="flex justify-between gap-3"><p className="font-medium">{job.farmerName || 'Farmer'}</p><p className="font-semibold text-[#C2410C]">{formatMoney(job.total)}</p></div><p className="mt-1 text-xs text-[#57534E]">{job.acres} acres · <StatusBadge status={job.status}/></p></article>)}</div>}</section>
        </aside>
      </div>
    </> : tab === 'today' ? (
      <section className="card p-5 sm:p-5">
        <h1 className="text-2xl font-semibold">Today&apos;s jobs</h1>
        {jobs.length === 0 ? (
          <div className="py-16 text-center">
            <Tractor className="mx-auto text-[#FDBA74]"/>
            <p className="mt-3 font-semibold">No jobs yet today</p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-[#E7E5E4]">
            {jobs.map((job) => (
              <button
                type="button"
                key={job.id}
                onClick={() => void openJobDetails(job)}
                className="grid w-full gap-3 py-3 text-left transition-colors hover:bg-[#FFF8F1] sm:grid-cols-[1fr_auto]"
                aria-label={`View job details for ${job.farmerName || 'Farmer'}`}
              >
                <div>
                  <p className="font-semibold">{job.farmerName || 'Farmer'}</p>
                  <p className="mt-1 text-sm text-[#57534E]">{job.acres} acres · <StatusBadge status={job.status}/></p>
                </div>
                <p className="font-semibold text-[#C2410C]">{formatMoney(job.total)}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    ) : (
      <>
        <AccountProfile
          name={userName || 'Driver'}
          role="Driver"
          username={username}
          email={email}
          phone={phone}
          partyId={partyId}
          nationalId={nationalId}
          payoutNumber={payoutNumber}
          status="Active"
        />
        <button type="button" onClick={logout} className="tap-button mt-4 flex w-full max-w-xl items-center justify-center border border-[#B91C1C] px-5 text-[#B91C1C]">Log out</button>
      </>
    )}
  </main></div>
  <BottomTabBar role="DRIVER" activeTab={tab} onNavigate={(value)=>navigateTab(value as DriverTab)} />
  {jobDetailsOpen && (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#431407]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-details-title"
      onClick={closeJobDetails}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-t-[24px] bg-white shadow-2xl sm:rounded-[24px]"
      >
        <div className="flex items-start justify-between border-b border-[#E7E5E4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C2410C]">Job details</p>
            <h2 id="job-details-title" className="mt-1 text-xl font-semibold">{selectedJob?.farmerName || 'Farmer'}</h2>
          </div>
          <button type="button" aria-label="Close job details" onClick={closeJobDetails} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#57534E] hover:bg-[#F5F5F4]"><X size={20}/></button>
        </div>
        <div className="max-h-[70dvh] overflow-y-auto px-5 py-5 sm:px-6">
          {jobDetailsLoading ? (
            <p className="py-8 text-center text-sm text-[#57534E]">Loading the latest job details...</p>
          ) : jobDetailsError ? (
            <p role="alert" className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{jobDetailsError}</p>
          ) : selectedJob ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[12px] bg-[#FFF8F1] p-4">
                  <p className="text-xs text-[#57534E]">Status</p>
                  <div className="mt-2"><StatusBadge status={selectedJob.status}/></div>
                </div>
                <div className="rounded-[12px] bg-[#FFF8F1] p-4">
                  <p className="text-xs text-[#57534E]">Amount</p>
                  <p className="mt-2 text-lg font-semibold text-[#C2410C]">{formatMoney(selectedJob.total)}</p>
                </div>
              </div>
              <dl className="mt-5 divide-y divide-[#E7E5E4] rounded-[12px] border border-[#E7E5E4] px-4">
                <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Acres</dt><dd className="font-semibold">{selectedJob.acres}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Driver</dt><dd className="text-right font-semibold">{selectedJob.driverName || userName || 'Driver'}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Tractor number</dt><dd className="text-right font-semibold">{selectedJob.tractorRegistrationPlate || tractors.find((tractor) => tractor.id === selectedJob.tractorId)?.registrationPlate || selectedJob.tractorId || 'Not available'}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Job ID</dt><dd className="max-w-[220px] truncate font-semibold" title={selectedJob.id}>{selectedJob.id}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Created</dt><dd className="text-right font-semibold">{new Date(selectedJob.createdAt).toLocaleString()}</dd></div>
                {selectedJob.remarks && <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-[#57534E]">Remarks</dt><dd className="max-w-[220px] text-right font-semibold">{selectedJob.remarks}</dd></div>}
              </dl>
              <div className="mt-5">
                <p className="text-sm font-semibold">Payment split</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  {[
                    ['Tractor owner', selectedJob.split.tractorOwner],
                    ['Driver', selectedJob.split.driver],
                    ['Sacco', selectedJob.split.sacco],
                    ['Aggregator', selectedJob.split.aggregator],
                    ['PayAssure', selectedJob.split.payAssure],
                  ].map(([label, amount]) => (
                    <div key={String(label)} className="flex justify-between gap-2 rounded-[8px] bg-[#F5F5F4] px-3 py-2">
                      <span className="text-[#57534E]">{label}</span>
                      <b>{formatMoney(Number(amount))}</b>
                    </div>
                  ))}
                </div>
              </div>
              {selectedJob.payouts?.length ? (
                <div className="mt-5">
                  <p className="text-sm font-semibold">Payouts</p>
                  <div className="mt-2 space-y-2">
                    {selectedJob.payouts.map((payout, index) => (
                      <div key={`${payout.partyRole ?? 'payout'}-${index}`} className="flex items-center justify-between rounded-[8px] border border-[#E7E5E4] px-3 py-2 text-sm">
                        <span className="text-[#57534E]">{payout.partyRole || 'Recipient'}</span>
                        <span className="font-semibold">{formatMoney(payout.amount)} · {payout.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="border-t border-[#E7E5E4] px-5 py-4 sm:px-6">
          <button type="button" onClick={closeJobDetails} className="tap-button w-full border border-[#D6D3D1] bg-white">Close</button>
        </div>
      </div>
    </div>
  )}
  {confirm&&(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#431407]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-confirmation-title"
      onClick={closeConfirmModal}
    >
      <div onClick={(event)=>event.stopPropagation()} className="w-full max-w-lg rounded-t-[24px] bg-white shadow-2xl sm:rounded-[24px]">
        <div className="flex items-start justify-between border-b border-[#E7E5E4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C2410C]">Payment prompt</p>
            <h2 id="payment-confirmation-title" className="mt-1 text-xl font-semibold sm:text-2xl">Confirm payment details</h2>
          </div>
          <button type="button" aria-label="Close" onClick={closeConfirmModal} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#57534E] hover:bg-[#F5F5F4]"><X size={20}/></button>
        </div>
        <div className="max-h-[70dvh] overflow-y-auto px-5 py-5 sm:px-6">
          <div className="rounded-[16px] border border-[#FED7AA] bg-[#FFF8F1] p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A3412]">Farmer</p>
                <p className="mt-1 text-lg font-semibold">{chosenFarmer?.name}</p>
              </div>
              <span className="rounded-full bg-[#FFEDD5] px-3 py-1 text-sm font-semibold text-[#C2410C]">{formatMoney(total)}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#FED7AA] pt-4">
              <div>
                <p className="text-xs text-[#57534E]">Area</p>
                <p className="mt-1 font-semibold">{acres} acre{Number(acres) === 1 ? '' : 's'}</p>
              </div>
              <div>
                <p className="text-xs text-[#57534E]">Registered number</p>
                <p className="mt-1 font-semibold">{chosenFarmer?.phone}</p>
              </div>
            </div>
          </div>
          <div className="mt-5">
            <label htmlFor="prompt-phone" className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Phone size={17} className="text-[#C2410C]"/>
              Payment phone number <span className="font-normal text-[#57534E]">(optional)</span>
            </label>
            <input
              id="prompt-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className="field-input"
              value={promptPhone}
              onChange={(event)=>{setPromptPhone(event.target.value); if (promptPhoneError) setPromptPhoneError('');}}
              placeholder={chosenFarmer?.phone || 'e.g. 254712345678'}
              aria-describedby="prompt-phone-help"
            />
            <p id="prompt-phone-help" className={`mt-2 text-sm ${promptPhoneError ? 'font-semibold text-[#B91C1C]' : 'text-[#57534E]'}`}>
              {promptPhoneError || `Leave blank to prompt ${chosenFarmer?.name || 'the registered farmer'} at ${chosenFarmer?.phone || 'their registered number'}.`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-[#E7E5E4] px-5 py-4 sm:px-6">
          <button type="button" className="tap-button border border-[#D6D3D1] bg-white" onClick={closeConfirmModal}>Go back</button>
          <button type="button" disabled={submitting} className="tap-button bg-[#C2410C] px-3 text-white disabled:opacity-60" onClick={submitJob}>{submitting?'Sending prompt...':'Send prompt'}</button>
        </div>
      </div>
    </div>
  )}
  <PaymentStatusModal
    open={statusModalOpen}
    amount={statusAmount}
    phone={statusPhone}
    paymentId={paymentId}
    status={paymentStatusHook}
    onDone={finishPayment}
    onTryAgain={tryAgainPayment}
    onCloseFinal={closeFinalPayment}
    onClose={closePaymentStatusModal}
  />
</div>;
}
