'use client';

import { useEffect, useState } from 'react';
import { Clock3, RefreshCw, Tractor, Users } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import SideNav from '@/components/SideNav';
import BottomTabBar from '@/components/BottomTabBar';
import AccountProfile from '@/components/AccountProfile';
import { useToast } from '@/components/ToastProvider';
import { StatusBadge } from '@/components/ui';
import { formatMoney } from '@/lib/split';
import { apiFetch } from '@/lib/api/browser';
import type { DashboardFigures, Driver, Job, Tractor as TractorType } from '@/lib/types';

type OwnerTab = 'overview' | 'tractors' | 'drivers' | 'jobs' | 'profile';

export default function OwnerPage() {
  const toast = useToast();
  const [figures, setFigures] = useState<DashboardFigures | null>(null);
  const [tractors, setTractors] = useState<TractorType[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [partyId, setPartyId] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [payoutNumber, setPayoutNumber] = useState('');
  const [ownerStatus, setOwnerStatus] = useState<'PENDING'|'APPROVED'|'REJECTED'|'SUSPENDED'>('PENDING');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<OwnerTab>('overview');
  const [addTractorOpen, setAddTractorOpen] = useState(false);
  const [tractorSubmitting, setTractorSubmitting] = useState(false);
  const [addDriverOpen, setAddDriverOpen] = useState(false);
  const [driverSubmitting, setDriverSubmitting] = useState(false);
  const [driverForm, setDriverForm] = useState({ name:'', phone:'', nationalId:'', licenceNumber:'', payoutNumber:'', tractorId:'' });
  const [tractorForm, setTractorForm] = useState({ registration:'', make:'', model:'', year:'', nickname:'', notes:'' });

  useEffect(() => {
    const syncTab = () => {
      const params = new URLSearchParams(window.location.search);
      const value = params.get('tab');
      const next = value === 'tractors' || value === 'drivers' || value === 'jobs' || value === 'profile' ? value : 'overview';
      setTab(next);
      setAddTractorOpen(params.get('tab') === 'tractors' && params.get('modal') === 'add-tractor' && params.get('open') === 'true');
      setAddDriverOpen(params.get('tab') === 'drivers' && params.get('modal') === 'add-driver' && params.get('open') === 'true');
      if (!params.get('tab')) {
        params.set('tab', next);
        window.history.replaceState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
      }
    };
    syncTab();
    window.addEventListener('popstate', syncTab);
    return () => window.removeEventListener('popstate', syncTab);
  }, []);

  function openAddTractor() {
    setTab('tractors');
    setAddTractorOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'tractors');
    params.set('modal', 'add-tractor');
    params.set('open', 'true');
    window.history.pushState({ tab:'tractors', modal:'add-tractor', open:true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeAddTractor() {
    setAddTractorOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function submitTractor(event: React.FormEvent) {
    event.preventDefault();
    setTractorSubmitting(true);
    try {
      const response = await apiFetch('/api/owner/tractors', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(tractorForm) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not add tractor');
      closeAddTractor(); setReload((value)=>value+1); toast('Tractor added successfully','success');
      setTractorForm({ registration:'', make:'', model:'', year:'', nickname:'', notes:'' });
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not add tractor','error'); }
    finally { setTractorSubmitting(false); }
  }

  function openAddDriver() {
    setTab('drivers'); setAddDriverOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab','drivers'); params.set('modal','add-driver'); params.set('open','true');
    window.history.pushState({ tab:'drivers', modal:'add-driver', open:true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeAddDriver() {
    setAddDriverOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.delete('modal'); params.delete('open'); params.delete('id');
    window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function submitDriver(event: React.FormEvent) {
    event.preventDefault(); setDriverSubmitting(true);
    try {
      const response = await apiFetch('/api/owner/drivers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(driverForm)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not add driver');
      closeAddDriver(); setReload((value)=>value+1); toast('Driver added successfully','success');
      setDriverForm({ name:'', phone:'', nationalId:'', licenceNumber:'', payoutNumber:'', tractorId:'' });
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not add driver','error'); }
    finally { setDriverSubmitting(false); }
  }

  function navigateTab(next: OwnerTab) {
    setTab(next); setAddTractorOpen(false); setAddDriverOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', next);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: next }, '', `${window.location.pathname}?${params.toString()}`);
  }

  useEffect(() => {
    if (!addTractorOpen && !addDriverOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setAddTractorOpen(false); setAddDriverOpen(false);
      const params = new URLSearchParams(window.location.search);
      params.delete('modal'); params.delete('open'); params.delete('id');
      window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addTractorOpen, addDriverOpen, tab]);

  useEffect(() => {
    apiFetch('/api/auth/me').then((response)=>response.ok?response.json():{} as Promise<{user?:{name:string;username?:string;phone?:string;email?:string;partyId?:string;ownerId?:string;nationalId?:string;payoutNumber?:string;ownerStatus?:string}}>) .then((data)=>{
      if (data.user) {
        setName(data.user.name ?? ''); setPhone(data.user.phone ?? ''); setEmail(data.user.email ?? '');
        setPartyId(data.user.partyId ?? data.user.ownerId ?? ''); setNationalId(data.user.nationalId ?? ''); setPayoutNumber(data.user.payoutNumber ?? '');
        setOwnerStatus(data.user.ownerStatus ?? 'APPROVED');
      }
    }).catch(()=>{});

    let cancelled = false;
    async function load() {
      setError('');
      try {
        const [dashboardResponse, tractorResponse, driverResponse, jobResponse] = await Promise.all([
          apiFetch('/api/owner/dashboard'), apiFetch('/api/owner/tractors'), apiFetch('/api/owner/drivers'), apiFetch('/api/owner/jobs'),
        ]);
        if (!dashboardResponse.ok) throw new Error('Owner dashboard could not be loaded');
        const dashboard = await dashboardResponse.json();
        if (cancelled) return;
        setFigures(dashboard.figures ?? null);
        if (dashboard.user) {
          setName(dashboard.user.name); setUsername(dashboard.user.username ?? ''); setPhone(dashboard.user.phone ?? ''); setEmail(dashboard.user.email ?? '');
          setNationalId(dashboard.user.nationalId ?? ''); setPayoutNumber(dashboard.user.payoutNumber ?? '');
          setPartyId(dashboard.user.partyId ?? dashboard.user.ownerId ?? '');
          setOwnerStatus(dashboard.user.ownerStatus ?? 'APPROVED');
        }
        const [tractorData, driverData, jobData] = await Promise.all([
          tractorResponse.ok ? tractorResponse.json() as Promise<{tractors?:TractorType[]}> : Promise.resolve({} as {tractors?:TractorType[]}),
          driverResponse.ok ? driverResponse.json() as Promise<{drivers?:Driver[]}> : Promise.resolve({} as {drivers?:Driver[]}),
          jobResponse.ok ? jobResponse.json() as Promise<{jobs?:Job[]}> : Promise.resolve({} as {jobs?:Job[]}),
        ]);
        if (cancelled) return;
        setTractors(tractorData.tractors ?? []); setDrivers(driverData.drivers ?? []); setJobs(jobData.jobs ?? []);
      } catch (caught) { if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load owner information'); }
    }
    load();
    return () => { cancelled = true; };
  }, [reload]);

  const title = tab === 'overview' ? 'Overview' : tab === 'tractors' ? 'Tractors' : tab === 'drivers' ? 'Drivers' : tab === 'jobs' ? 'Jobs & earnings' : 'Profile';
  const firstName = name.trim().split(/\s+/)[0] || 'there';
  const paidJobs = jobs.filter((job) => job.status === 'PAID' || job.status === 'SPLIT_COMPLETED').length;

  if (ownerStatus !== 'APPROVED' && !error) {
    return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="OWNER" name={name || 'Tractor owner'} activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /><main className="grid min-h-dvh flex-1 place-items-center px-5"><section className="card max-w-md p-5 text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#FFEDD5] text-[#C2410C]"><Clock3 size={30}/></span><h1 className="mt-5 text-2xl font-semibold">Waiting for SACCO approval</h1><p className="mt-3 text-base leading-7 text-[#57534E]">Your request has been sent. You can use the app after the SACCO approves you.</p></section></main><BottomTabBar role="OWNER" activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /></div>;
  }

  return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="OWNER" name={name || 'Tractor owner'} activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /><div className="min-w-0 flex-1"><AppHeader title={title} actionLabel={tab === 'tractors' ? 'Add tractor' : tab === 'drivers' ? 'Add driver' : undefined} onAction={()=>tab === 'tractors' ? openAddTractor() : tab === 'drivers' ? openAddDriver() : undefined} /><main className="mx-auto w-full max-w-[1600px] px-4 py-6 pb-32 sm:px-6 lg:px-8 lg:pb-8">
    {error ? <section className="card p-5 text-center"><p className="font-semibold text-[#B91C1C]">Could not load owner data</p><p className="mt-2 text-[#57534E]">{error}</p><button onClick={()=>setReload((value)=>value+1)} className="tap-button mx-auto mt-5 flex items-center gap-2 bg-[#C2410C] px-5 text-white"><RefreshCw size={18}/>Retry</button></section> : tab === 'overview' ? <>
      <section className="relative overflow-hidden rounded-[16px] bg-gradient-to-r from-[#9A3412] to-[#C2410C] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-6"><div className="absolute -right-16 -top-20 h-48 w-48 rotate-12 rounded-[32px] border-[18px] border-[#FDBA74]/20"/><div className="relative"><p className="text-sm font-semibold text-[#FFEDD5]">Good morning, {firstName}</p><p className="mt-3 text-page-title font-semibold">{formatMoney(figures?.earningsThisMonth ?? 0)}</p><p className="mt-2 text-base text-[#FFEDD5]">{paidJobs} jobs paid this month</p></div></section>
      <div className="mt-6 grid gap-3 md:grid-cols-3">{[{label:'Tractors',value:figures?.tractors ?? tractors.length,icon:<Tractor/>},{label:'Drivers',value:figures?.drivers ?? drivers.length,icon:<Users/>},{label:'Jobs this month',value:figures?.jobsThisMonth ?? jobs.length,icon:<Clock3/>}].map((stat)=><section key={stat.label} className="card p-5"><span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#FFEDD5] text-[#C2410C]">{stat.icon}</span><p className="mt-5 text-sm font-semibold text-[#57534E]">{stat.label}</p><p className="mt-1 text-card-value font-semibold leading-none">{stat.value}</p><button onClick={()=>navigateTab(stat.label === 'Tractors' ? 'tractors' : stat.label === 'Drivers' ? 'drivers' : 'jobs')} className="mt-5 text-sm font-semibold text-[#9A3412]">View {stat.label.toLowerCase()}</button></section>)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]"><section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Recent jobs</h2>{jobs.length===0?<div className="py-12 text-center"><Tractor className="mx-auto text-[#FDBA74]"/><p className="mt-3 text-base text-[#57534E]">No jobs have been recorded yet.</p></div>:<div className="mt-4 divide-y divide-[#E7E5E4]">{jobs.slice(0,6).map((job)=><article key={job.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto]"><div><p className="font-semibold">{job.farmerName}</p><p className="mt-1 text-sm text-[#57534E]">{job.acres} acres · Driver: {job.driverId}</p></div><div className="sm:text-right"><p className="font-semibold text-[#C2410C]">{formatMoney(job.split.tractorOwner)}</p><StatusLabel status={job.status}/></div></article>)}</div>}</section><section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Tractors</h2>{tractors.map((tractor)=><article key={tractor.id} className="mb-3 rounded-[12px] border border-[#E7E5E4] p-4"><p className="font-semibold">{tractor.registrationPlate}</p><p className="mt-1 text-sm text-[#57534E]">{tractor.nickname}</p></article>)}</section></div>
    </> : tab === 'tractors' ? <section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Tractors</h2>{tractors.length === 0 ? <div className="py-16 text-center"><Tractor className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No tractors added yet</p></div> : <div className="mt-5 grid gap-3 sm:grid-cols-2">{tractors.map((tractor)=><article key={tractor.id} className="rounded-[12px] border border-[#E7E5E4] p-5"><p className="font-semibold">{tractor.registrationPlate}</p><p className="mt-1 text-sm text-[#57534E]">{tractor.make} {tractor.model} · {tractor.year}</p><p className="mt-3 text-sm font-semibold text-[#9A3412]">{tractor.nickname}</p></article>)}</div>}</section> : tab === 'drivers' ? <section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Drivers</h2>{drivers.length===0?<div className="py-16 text-center"><Users className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No drivers added yet</p></div>:<div className="mt-5 space-y-3">{drivers.map((driver)=><article key={driver.id} className="flex items-center justify-between rounded-[12px] border border-[#E7E5E4] p-5"><div><p className="font-semibold">{driver.name}</p><p className="mt-1 text-sm text-[#57534E]">{driver.tractorId?'Assigned to a tractor':'Not assigned'}</p></div><span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#15803D]">Active</span></article>)}</div>}</section> : tab === 'jobs' ? <section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Jobs & earnings</h2>{jobs.length===0?<div className="py-16 text-center"><Clock3 className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No jobs recorded yet</p></div>:<div className="mt-5 divide-y divide-[#E7E5E4]">{jobs.map((job)=><article key={job.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_auto]"><div><p className="font-semibold">{job.farmerName}</p><p className="mt-1 text-sm text-[#57534E]"><span>{job.acres} acres · </span><StatusBadge status={job.status}/> </p></div><div className="sm:text-right"><p className="font-semibold text-[#C2410C]">{formatMoney(job.split.tractorOwner)}</p><StatusLabel status={job.status}/></div></article>)}</div>}</section> : null}
    {tab === 'profile' && <AccountProfile name={name} role="Tractor owner" username={username} email={email} phone={phone} partyId={partyId} nationalId={nationalId} payoutNumber={payoutNumber} status={ownerStatus === 'APPROVED' ? 'Active' : ownerStatus}/>}
  {addDriverOpen&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-[#431407]/50 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="add-driver-title" onClick={closeAddDriver}><div onClick={(event)=>event.stopPropagation()} className="w-full max-w-lg rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><p className="text-sm font-semibold text-[#9A3412]">Driver details</p><h2 id="add-driver-title" className="mt-1 text-2xl font-semibold">Add driver</h2><form onSubmit={submitDriver} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input required className="field-input mt-2" value={driverForm.name} onChange={(event)=>setDriverForm((value)=>({...value,name:event.target.value}))} placeholder="Peter Driver"/></label><label className="text-sm font-semibold">Phone<input required className="field-input mt-2" value={driverForm.phone} onChange={(event)=>setDriverForm((value)=>({...value,phone:event.target.value}))} placeholder="254700000003"/></label><label className="text-sm font-semibold">National ID<input className="field-input mt-2" value={driverForm.nationalId} onChange={(event)=>setDriverForm((value)=>({...value,nationalId:event.target.value}))} placeholder="12345678"/></label><label className="text-sm font-semibold">Licence number<input className="field-input mt-2" value={driverForm.licenceNumber} onChange={(event)=>setDriverForm((value)=>({...value,licenceNumber:event.target.value}))} placeholder="DL-44521"/></label><label className="text-sm font-semibold sm:col-span-2">M-Pesa payout number<input required className="field-input mt-2" value={driverForm.payoutNumber} onChange={(event)=>setDriverForm((value)=>({...value,payoutNumber:event.target.value}))} placeholder="254700000003"/></label><div className="grid grid-cols-2 gap-3 sm:col-span-2"><button type="button" onClick={closeAddDriver} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button><button disabled={driverSubmitting||!driverForm.name||!driverForm.phone||!driverForm.payoutNumber} className="tap-button bg-[#C2410C] text-white disabled:opacity-50">{driverSubmitting?'Adding...':'Add driver'}</button></div></form></div></div>}
  {addTractorOpen&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-[#431407]/50 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="add-tractor-title" onClick={closeAddTractor}><div onClick={(event)=>event.stopPropagation()} className="w-full max-w-lg rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><p className="text-sm font-semibold text-[#9A3412]">Tractor details</p><h2 id="add-tractor-title" className="mt-1 text-2xl font-semibold">Add tractor</h2><form onSubmit={submitTractor} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Registration<input required className="field-input mt-2" value={tractorForm.registration} onChange={(event)=>setTractorForm((value)=>({...value,registration:event.target.value}))} placeholder="KDA 123A"/></label><label className="text-sm font-semibold">Nickname<input required className="field-input mt-2" value={tractorForm.nickname} onChange={(event)=>setTractorForm((value)=>({...value,nickname:event.target.value}))} placeholder="Red tractor"/></label><label className="text-sm font-semibold">Make<input className="field-input mt-2" value={tractorForm.make} onChange={(event)=>setTractorForm((value)=>({...value,make:event.target.value}))} placeholder="New Holland"/></label><label className="text-sm font-semibold">Model<input className="field-input mt-2" value={tractorForm.model} onChange={(event)=>setTractorForm((value)=>({...value,model:event.target.value}))} placeholder="TT75"/></label><label className="text-sm font-semibold sm:col-span-2">Year<input className="field-input mt-2" type="number" min="1900" value={tractorForm.year} onChange={(event)=>setTractorForm((value)=>({...value,year:event.target.value}))} placeholder="2024"/></label><label className="text-sm font-semibold sm:col-span-2">Notes<textarea className="field-input mt-2 min-h-24 resize-y" value={tractorForm.notes} onChange={(event)=>setTractorForm((value)=>({...value,notes:event.target.value}))} placeholder="Optional notes"/></label><div className="grid grid-cols-2 gap-3 sm:col-span-2"><button type="button" onClick={closeAddTractor} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button><button disabled={tractorSubmitting||!tractorForm.registration||!tractorForm.nickname} className="tap-button bg-[#C2410C] text-white disabled:opacity-50">{tractorSubmitting?'Adding...':'Add tractor'}</button></div></form></div></div>}
  </main></div><BottomTabBar role="OWNER" activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /></div>;
}

function StatusLabel({status}:{status:Job['status']}) {
  return <StatusBadge status={status} />;
}
