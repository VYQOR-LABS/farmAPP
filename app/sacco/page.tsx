'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Search, Tractor as TractorIcon, UserPlus, Users } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import SideNav from '@/components/SideNav';
import BottomTabBar from '@/components/BottomTabBar';
import { useToast } from '@/components/ToastProvider';
import AccountProfile from '@/components/AccountProfile';
import { formatMoney } from '@/lib/split';
import { apiFetch, logoutToLogin } from '@/lib/api/browser';
import { StatusBadge } from '@/components/ui';
import JobCardRow from '@/components/JobCardRow';
import type { DashboardFigures, Farmer, Job, Owner, Tractor } from '@/lib/types';

type SaccoTab = 'overview' | 'farmers' | 'owners' | 'jobs' | 'profile';

export default function SaccoPage() {
  const toast = useToast();
  const [figures, setFigures] = useState<DashboardFigures | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [partyId, setPartyId] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [payoutNumber, setPayoutNumber] = useState('');
  const [search, setSearch] = useState('');
  const [ownerSearch, setOwnerSearch] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [selectedOwner, setSelectedOwner] = useState<Owner | null>(null);
  const [ownerTractors, setOwnerTractors] = useState<Tractor[]>([]);
  const [ownerTractorsLoading, setOwnerTractorsLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<SaccoTab>('overview');
  const [registerFarmerOpen, setRegisterFarmerOpen] = useState(false);
  const [farmerSubmitting, setFarmerSubmitting] = useState(false);
  const [farmerForm, setFarmerForm] = useState({ name:'', phone:'', location:'', nationalId:'' });

  useEffect(() => {
    const syncTab = () => {
      const params = new URLSearchParams(window.location.search);
      const value = params.get('tab');
      const next = value === 'farmers' || value === 'owners' || value === 'jobs' || value === 'profile' ? value : 'overview';
      setTab(next);
      setRegisterFarmerOpen(params.get('tab') === 'farmers' && params.get('modal') === 'register-farmer' && params.get('open') === 'true');
      if (!params.get('tab')) {
        params.set('tab', next);
        window.history.replaceState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
      }
    };
    syncTab();
    window.addEventListener('popstate', syncTab);
    return () => window.removeEventListener('popstate', syncTab);
  }, []);

  function openRegisterFarmer() {
    setTab('farmers'); setRegisterFarmerOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab','farmers'); params.set('modal','register-farmer'); params.set('open','true');
    window.history.pushState({ tab:'farmers', modal:'register-farmer', open:true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeRegisterFarmer() {
    setRegisterFarmerOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.delete('modal'); params.delete('open'); params.delete('id');
    window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function submitFarmer(event: React.FormEvent) {
    event.preventDefault(); setFarmerSubmitting(true);
    try {
      const response = await apiFetch('/api/sacco/farmers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(farmerForm)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not register farmer');
      closeRegisterFarmer(); setReload((value)=>value+1); toast('Farmer registered successfully','success');
      setFarmerForm({ name:'', phone:'', location:'', nationalId:'' });
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not register farmer','error'); }
    finally { setFarmerSubmitting(false); }
  }

  function navigateTab(next: SaccoTab) {
    setTab(next); setRegisterFarmerOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', next);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
  }

  useEffect(() => {
    if (!registerFarmerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setRegisterFarmerOpen(false);
      const params = new URLSearchParams(window.location.search);
      params.delete('modal'); params.delete('open'); params.delete('id');
      window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerFarmerOpen, tab]);

  useEffect(() => {
    apiFetch('/api/auth/me').then((response)=>response.ok?response.json():{} as Promise<{user?:{name:string;username?:string;phone?:string;email?:string;partyId?:string;saccoId?:string;nationalId?:string;payoutNumber?:string}}>) .then((data)=>{
      if (data.user) {
        setName(data.user.name ?? ''); setPhone(data.user.phone ?? ''); setEmail(data.user.email ?? '');
        setPartyId(data.user.partyId ?? data.user.saccoId ?? ''); setNationalId(data.user.nationalId ?? ''); setPayoutNumber(data.user.payoutNumber ?? '');
      }
    }).catch(()=>{});

    let cancelled = false;
    async function load() {
      setError('');
      try {
        const [dashboardResponse, farmersResponse, ownersResponse, jobsResponse] = await Promise.all([
          apiFetch('/api/sacco/dashboard'),
          apiFetch(`/api/sacco/farmers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
          apiFetch('/api/sacco/owners'),
          apiFetch('/api/sacco/jobs'),
        ]);
        if (!dashboardResponse.ok) throw new Error('SACCO dashboard could not be loaded');
        const dashboard = await dashboardResponse.json();
        if (cancelled) return;
        setFigures(dashboard.figures ?? null);
        if (dashboard.user) { setName(dashboard.user.name); setUsername(dashboard.user.username ?? ''); setPhone(dashboard.user.phone ?? ''); setEmail(dashboard.user.email ?? ''); setNationalId(dashboard.user.nationalId ?? ''); setPayoutNumber(dashboard.user.payoutNumber ?? ''); setPartyId(dashboard.user.partyId ?? dashboard.user.saccoId ?? ''); }
        const [farmerData, ownerData, jobData] = await Promise.all([
          farmersResponse.ok ? farmersResponse.json() as Promise<{farmers?:Farmer[]}> : Promise.resolve({} as {farmers?:Farmer[]}),
          ownersResponse.ok ? ownersResponse.json() as Promise<{owners?:Owner[]}> : Promise.resolve({} as {owners?:Owner[]}),
          jobsResponse.ok ? jobsResponse.json() as Promise<{jobs?:Job[]}> : Promise.resolve({} as {jobs?:Job[]}),
        ]);
        if (cancelled) return;
        setFarmers(farmerData.farmers ?? []); setOwners(ownerData.owners ?? []); setJobs(jobData.jobs ?? []);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load SACCO information');
      }
    }
    load();
    return () => { cancelled = true; };
  }, [search, reload]);

  const pendingOwners = owners.filter((owner) => owner.status === 'PENDING');
  const normalizedSearch = search.trim().toLowerCase();
  const visibleFarmers = normalizedSearch
    ? farmers.filter((farmer) => `${farmer.name} ${farmer.phone} ${farmer.location ?? ''}`.toLowerCase().includes(normalizedSearch))
    : farmers;
  const normalizedOwnerSearch = ownerSearch.trim().toLowerCase();
  const visibleOwners = normalizedOwnerSearch
    ? owners.filter((owner) => `${owner.name} ${owner.phone}`.toLowerCase().includes(normalizedOwnerSearch))
    : owners;
  const normalizedJobSearch = jobSearch.trim().toLowerCase();
  const visibleJobs = normalizedJobSearch
    ? jobs.filter((job) => `${job.farmerName} ${job.tractorRegistrationPlate ?? ''} ${job.status} ${job.acres}`.toLowerCase().includes(normalizedJobSearch))
    : jobs;
  const title = tab === 'overview' ? 'Overview' : tab === 'farmers' ? 'Farmers' : tab === 'owners' ? 'Tractor owners' : tab === 'jobs' ? 'Jobs' : 'Profile';

  async function updateOwner(owner: Owner, decision: 'APPROVED'|'REJECTED') {
    const response = await apiFetch('/api/sacco/owners', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: owner.id, decision }) });
    const data = await response.json();
    if (!response.ok) { toast(data.error || 'Could not update owner', 'error'); return; }
    toast(`${owner.name} ${decision === 'APPROVED' ? 'approved' : 'rejected'}`, 'success');
    setReload((value) => value + 1);
  }

  async function openOwner(owner: Owner) {
    setSelectedOwner(owner);
    setOwnerTractors([]);
    setOwnerTractorsLoading(true);
    try {
      const response = await apiFetch(`/api/sacco/owners/${encodeURIComponent(owner.id)}/tractors`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load owner tractors');
      setOwnerTractors(data.tractors ?? []);
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not load owner tractors', 'error');
    } finally {
      setOwnerTractorsLoading(false);
    }
  }

  function closeOwner() {
    setSelectedOwner(null);
    setOwnerTractors([]);
  }

  async function logout() {
    await logoutToLogin();
  }

  function getSaccoJobAmount(job: Job) {
    return job.split.sacco > 0 ? job.split.sacco : Math.round(job.acres * 100);
  }

  useEffect(() => {
    if (!selectedOwner) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeOwner();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOwner]);

  return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="SACCO" name={name || 'SACCO'} activeTab={tab} onNavigate={(value)=>navigateTab(value as SaccoTab)} /><div className="min-w-0 flex-1"><AppHeader title={title} actionLabel={tab === 'overview' || tab === 'farmers' ? 'Register farmer' : undefined} onAction={()=>tab === 'farmers' ? openRegisterFarmer() : navigateTab('farmers')} mobileSecondaryLabel={tab === 'profile' ? 'Log out' : undefined} onMobileSecondaryAction={tab === 'profile' ? logout : undefined} /><main className="mx-auto w-full max-w-[1600px] px-4 py-6 pb-32 sm:px-6 lg:px-8 lg:pb-8">
    {error ? <section className="card p-5 text-center"><p className="font-semibold text-[#B91C1C]">Could not load SACCO data</p><p className="mt-2 text-[#57534E]">{error}</p><button onClick={()=>setReload((value)=>value+1)} className="tap-button mx-auto mt-5 flex items-center gap-2 bg-[#C2410C] px-5 text-white"><RefreshCw size={18}/>Retry</button></section> : tab === 'overview' ? <>
      <section className="relative overflow-hidden rounded-[16px] bg-gradient-to-r from-[#9A3412] to-[#C2410C] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-6"><div className="absolute -right-16 -top-20 h-48 w-48 rotate-12 rounded-[32px] border-[18px] border-[#FDBA74]/20"/><div className="relative"><p className="text-sm font-semibold text-[#FFEDD5]">Good morning, {name.split(' ')[0] || 'SACCO'}</p><p className="mt-3 text-page-title font-semibold">{formatMoney(figures?.earningsThisMonth ?? 0)}</p><p className="mt-2 text-base text-[#FFEDD5]">{figures?.jobsThisMonth ?? jobs.length} jobs this month</p></div></section>
      <div className="mt-6"><section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Recent jobs</h2>{jobs.length === 0 ? <div className="py-12 text-center"><TractorIcon className="mx-auto text-[#FDBA74]"/><p className="mt-3 text-base text-[#57534E]">No recent jobs available.</p></div> : <div className="mt-4 divide-y divide-[#E7E5E4]">{jobs.slice(0,6).map((job)=><JobCardRow key={job.id} job={job} amountLabel="SACCO amount" amount={getSaccoJobAmount(job)}/>)}</div>}</section></div>
    </> : tab === 'farmers' ? <div className="grid gap-6 lg:grid-cols-[2fr_1fr]"><section className="card p-5 sm:p-5"><div className="relative"><input className="field-input pr-12" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search farmers"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{visibleFarmers.length === 0 ? <div className="py-16 text-center"><Users className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No farmers found</p></div> : <div className="mt-5 divide-y divide-[#E7E5E4]">{visibleFarmers.map((farmer)=><article key={farmer.id} className="flex items-center justify-between py-3"><div><p className="font-semibold">{farmer.name}</p><p className="mt-1 text-sm text-[#57534E]">{farmer.location || 'Location not provided'}</p></div><span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#15803D]">Active</span></article>)}</div>}</section><section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Pending approvals</h2>{pendingOwners.length === 0 ? <div className="py-12 text-center"><UserPlus className="mx-auto text-[#FDBA74]"/><p className="mt-3 text-base text-[#57534E]">No owners are waiting for approval.</p></div> : <div className="mt-4 space-y-3">{pendingOwners.map((owner)=><article key={owner.id} className="rounded-[12px] border border-[#E7E5E4] p-4"><p className="font-semibold">{owner.name}</p><p className="mt-1 text-sm text-[#57534E]">{owner.phone}</p><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={()=>updateOwner(owner,'APPROVED')} className="min-h-10 rounded-[12px] bg-[#15803D] text-sm font-semibold text-white">Approve</button><button onClick={()=>updateOwner(owner,'REJECTED')} className="min-h-10 rounded-[12px] border border-[#B91C1C] text-sm font-semibold text-[#B91C1C]">Reject</button></div></article>)}</div>}</section></div>
    : tab === 'owners' ? <section className="card p-5 sm:p-5"><div className="relative"><input className="field-input pr-12" value={ownerSearch} onChange={(event)=>setOwnerSearch(event.target.value)} placeholder="Search tractor owners"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{visibleOwners.length === 0 ? <div className="py-16 text-center"><UserPlus className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No tractor owners found</p></div> : <div className="mt-5 space-y-3">{visibleOwners.map((owner)=><article key={owner.id} role="button" tabIndex={0} onClick={()=>openOwner(owner)} onKeyDown={(event)=>{if(event.key==='Enter'||event.key===' ') {event.preventDefault(); openOwner(owner);}}} className="cursor-pointer rounded-[12px] border border-[#E7E5E4] p-5 transition-colors hover:border-[#FDBA74]"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{owner.name}</p><p className="mt-1 text-sm text-[#57534E]">{owner.phone}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${owner.status==='APPROVED'?'bg-[#DCFCE7] text-[#15803D]':owner.status==='PENDING'?'bg-[#FEF3C7] text-[#A16207]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{owner.status}</span></div>{owner.status==='PENDING'&&<div className="mt-4 grid grid-cols-2 gap-2"><button onClick={(event)=>{event.stopPropagation(); updateOwner(owner,'APPROVED');}} className="min-h-10 rounded-[12px] bg-[#15803D] text-sm font-semibold text-white">Approve</button><button onClick={(event)=>{event.stopPropagation(); updateOwner(owner,'REJECTED');}} className="min-h-10 rounded-[12px] border border-[#B91C1C] text-sm font-semibold text-[#B91C1C]">Reject</button></div>}</article>)}</div>}</section>
    : tab === 'jobs' ? <section className="card p-5 sm:p-5"><div className="relative"><input className="field-input pr-12" value={jobSearch} onChange={(event)=>setJobSearch(event.target.value)} placeholder="Search jobs"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{visibleJobs.length === 0 ? <div className="py-16 text-center"><TractorIcon className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No jobs found</p></div> : <div className="mt-5 divide-y divide-[#E7E5E4]">{visibleJobs.map((job)=><JobCardRow key={job.id} job={job} amountLabel="SACCO amount" amount={getSaccoJobAmount(job)}/>)}</div>}</section>
    : <AccountProfile name={name} role="SACCO" username={username} email={email} phone={phone} partyId={partyId} nationalId={nationalId} payoutNumber={payoutNumber} status="Active"/>}
  {selectedOwner&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-[#431407]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="owner-details-title" onClick={closeOwner}><div onClick={(event)=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-[#9A3412]">Tractor owner</p><h2 id="owner-details-title" className="mt-1 text-xl font-semibold">{selectedOwner.name}</h2></div><button type="button" onClick={closeOwner} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#D6D3D1] text-lg" aria-label="Close owner details">×</button></div><dl className="mt-5 grid gap-3 rounded-[12px] border border-[#E7E5E4] p-4"><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Phone</dt><dd className="font-semibold">{selectedOwner.phone}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">National ID</dt><dd className="font-semibold">{selectedOwner.nationalId || 'Not provided'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Payout number</dt><dd className="font-semibold">{selectedOwner.payoutNumber || 'Not provided'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Status</dt><dd><span className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedOwner.status==='APPROVED'?'bg-[#DCFCE7] text-[#15803D]':selectedOwner.status==='PENDING'?'bg-[#FEF3C7] text-[#A16207]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{selectedOwner.status}</span></dd></div></dl><div className="mt-5"><h3 className="text-lg font-semibold">Tractors</h3>{ownerTractorsLoading?<p className="py-8 text-center text-sm text-[#57534E]">Loading tractors...</p>:ownerTractors.length===0?  <div className="py-8 text-center"><TractorIcon className="mx-auto text-[#FDBA74]"/><p className="mt-3 text-sm text-[#57534E]">No tractors registered.</p></div>:<div className="mt-3 space-y-3">{ownerTractors.map((tractor)=><article key={tractor.id} className="rounded-[12px] border border-[#E7E5E4] p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{tractor.registrationPlate}</p><p className="mt-1 text-sm text-[#57534E]">{tractor.make} {tractor.model} · {tractor.year || 'Year not provided'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${tractor.active?'bg-[#DCFCE7] text-[#15803D]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{tractor.active?'Active':'Inactive'}</span></div>{tractor.nickname&&<p className="mt-3 text-sm font-semibold text-[#9A3412]">{tractor.nickname}</p>}</article>)}</div>}</div></div></div>}
  {registerFarmerOpen&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-[#431407]/50 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="register-farmer-title" onClick={closeRegisterFarmer}><div onClick={(event)=>event.stopPropagation()} className="w-full max-w-lg rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><p className="text-sm font-semibold text-[#9A3412]">Farmer details</p><h2 id="register-farmer-title" className="mt-1 text-xl font-semibold">Register farmer</h2><form onSubmit={submitFarmer} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input required className="field-input mt-2" value={farmerForm.name} onChange={(event)=>setFarmerForm((value)=>({...value,name:event.target.value}))} placeholder="Mary Farmer"/></label><label className="text-sm font-semibold">Phone<input required className="field-input mt-2" value={farmerForm.phone} onChange={(event)=>setFarmerForm((value)=>({...value,phone:event.target.value}))} placeholder="254700000004"/></label><label className="text-sm font-semibold">Location<input className="field-input mt-2" value={farmerForm.location} onChange={(event)=>setFarmerForm((value)=>({...value,location:event.target.value}))} placeholder="Nakuru"/></label><label className="text-sm font-semibold">National ID<input className="field-input mt-2" value={farmerForm.nationalId} onChange={(event)=>setFarmerForm((value)=>({...value,nationalId:event.target.value}))} placeholder="12345678"/></label><div className="grid grid-cols-2 gap-3 sm:col-span-2"><button type="button" onClick={closeRegisterFarmer} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button><button disabled={farmerSubmitting||!farmerForm.name||!farmerForm.phone} className="tap-button bg-[#C2410C] text-white disabled:opacity-50">{farmerSubmitting?'Registering...':'Register farmer'}</button></div></form></div></div>}
  </main></div><BottomTabBar role="SACCO" activeTab={tab} onNavigate={(value)=>navigateTab(value as SaccoTab)} /></div>;
}
