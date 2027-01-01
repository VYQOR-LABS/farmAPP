'use client';

import { useEffect, useState } from 'react';
import { Clock3, RefreshCw, Search, Tractor, Users } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import SideNav from '@/components/SideNav';
import BottomTabBar from '@/components/BottomTabBar';
import AccountProfile from '@/components/AccountProfile';
import { useToast } from '@/components/ToastProvider';
import JobCardRow from '@/components/JobCardRow';
import { formatMoney } from '@/lib/split';
import { apiFetch, logoutToLogin } from '@/lib/api/browser';
import { formatKenyanPhoneNumber, getKenyanPhoneNumberError, KENYAN_PHONE_ERROR } from '@/lib/phone-number';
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
  const [driverForm, setDriverForm] = useState({ name:'', phone:'', email:'', nationalId:'', licenceNumber:'', payoutNumber:'' });
  const [driverPhoneErrors, setDriverPhoneErrors] = useState({ phone: '', payoutNumber: '' });
  const [tractorForm, setTractorForm] = useState({ registration:'', make:'', model:'', year:'', nickname:'', notes:'' });
  const [tractorSearch, setTractorSearch] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [selectedTractor, setSelectedTractor] = useState<TractorType | null>(null);
  const [tractorEditOpen, setTractorEditOpen] = useState(false);
  const [tractorEditMode, setTractorEditMode] = useState(false);
  const [tractorEditForm, setTractorEditForm] = useState({ registration:'', make:'', model:'', year:'', nickname:'', notes:'' });
  const [driverSearch, setDriverSearch] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [driverDetailsOpen, setDriverDetailsOpen] = useState(false);
  const [driverEditMode, setDriverEditMode] = useState(false);
  const [driverEditForm, setDriverEditForm] = useState({ name:'', phone:'', email:'', nationalId:'', licenceNumber:'', payoutNumber:'', tractorId:'' });
  const [driverEditPhoneErrors, setDriverEditPhoneErrors] = useState({ phone: '', payoutNumber: '' });

  useEffect(() => {
    const syncTab = () => {
      const params = new URLSearchParams(window.location.search);
      const value = params.get('tab');
      const next = value === 'tractors' || value === 'drivers' || value === 'jobs' || value === 'profile' ? value : 'overview';
      setTab(next);
      setAddTractorOpen(params.get('tab') === 'tractors' && params.get('modal') === 'add-tractor' && params.get('open') === 'true');
      setAddDriverOpen(params.get('tab') === 'drivers' && params.get('modal') === 'add-driver' && params.get('open') === 'true');
      setTractorEditOpen(params.get('tab') === 'tractors' && params.get('modal') === 'tractor-details' && params.get('open') === 'true');
      setDriverDetailsOpen(params.get('tab') === 'drivers' && params.get('modal') === 'driver-details' && params.get('open') === 'true');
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

  function openTractor(tractor: TractorType) {
    setSelectedTractor(tractor);
    setTractorEditForm({
      registration: tractor.registrationPlate,
      make: tractor.make,
      model: tractor.model,
      year: tractor.year ? String(tractor.year) : '',
      nickname: tractor.nickname,
      notes: tractor.notes ?? '',
    });
    setTractorEditMode(false);
    setTractorEditOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'tractors');
    params.set('modal', 'tractor-details');
    params.set('open', 'true');
    params.set('id', tractor.id);
    window.history.pushState({ tab: 'tractors', modal: 'tractor-details', open: true, id: tractor.id }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeTractor() {
    setSelectedTractor(null);
    setTractorEditOpen(false);
    setTractorEditMode(false);
    const params = new URLSearchParams(window.location.search);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: 'tractors' }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function updateTractor() {
    if (!selectedTractor) return;
    try {
      const response = await apiFetch(`/api/owner/tractors/${encodeURIComponent(selectedTractor.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registration: tractorEditForm.registration,
          make: tractorEditForm.make,
          model: tractorEditForm.model,
          year: tractorEditForm.year ? Number(tractorEditForm.year) : null,
          nickname: tractorEditForm.nickname,
          notes: tractorEditForm.notes,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update tractor');
      closeTractor();
      setReload((value) => value + 1);
      toast('Tractor updated successfully', 'success');
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not update tractor', 'error');
    }
  }

  async function toggleTractor() {
    if (!selectedTractor) return;
    try {
      const response = await apiFetch(`/api/owner/tractors/${encodeURIComponent(selectedTractor.id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selectedTractor.active ? 'SUSPENDED' : 'ACTIVE' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update tractor');
      closeTractor();
      setReload((value) => value + 1);
      toast(selectedTractor.active ? 'Tractor disabled' : 'Tractor enabled', 'success');
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not update tractor', 'error');
    }
  }

  async function deleteTractor() {
    if (!selectedTractor) return;
    if (!window.confirm(`Delete tractor ${selectedTractor.registrationPlate}? This action cannot be undone.`)) return;
    try {
      const response = await apiFetch(`/api/owner/tractors/${encodeURIComponent(selectedTractor.id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete tractor');
      closeTractor();
      setReload((value) => value + 1);
      toast('Tractor deleted successfully', 'success');
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not delete tractor', 'error');
    }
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
    setDriverPhoneErrors({ phone: '', payoutNumber: '' });
    setTab('drivers'); setAddDriverOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab','drivers'); params.set('modal','add-driver'); params.set('open','true');
    window.history.pushState({ tab:'drivers', modal:'add-driver', open:true }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeAddDriver() {
    setAddDriverOpen(false);
    setDriverPhoneErrors({ phone: '', payoutNumber: '' });
    const params = new URLSearchParams(window.location.search);
    params.delete('modal'); params.delete('open'); params.delete('id');
    window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function openDriver(driver: Driver) {
    setSelectedDriver(driver);
    setDriverEditPhoneErrors({ phone: '', payoutNumber: '' });
    setDriverEditForm({
      name: driver.name,
      phone: driver.phone,
      email: driver.email ?? '',
      nationalId: driver.nationalId,
      licenceNumber: driver.licenceNumber,
      payoutNumber: driver.payoutNumber,
      tractorId: driver.tractorId ?? '',
    });
    setDriverEditMode(false);
    setDriverDetailsOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'drivers');
    params.set('modal', 'driver-details');
    params.set('open', 'true');
    params.set('id', driver.id);
    window.history.pushState({ tab: 'drivers', modal: 'driver-details', open: true, id: driver.id }, '', `${window.location.pathname}?${params.toString()}`);
  }

  function closeDriver() {
    setSelectedDriver(null);
    setDriverDetailsOpen(false);
    setDriverEditMode(false);
    setDriverEditPhoneErrors({ phone: '', payoutNumber: '' });
    const params = new URLSearchParams(window.location.search);
    params.delete('modal');
    params.delete('open');
    params.delete('id');
    window.history.pushState({ tab: 'drivers' }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function updateDriver() {
    if (!selectedDriver) return;
    const formattedPhone = formatKenyanPhoneNumber(driverEditForm.phone);
    const formattedPayoutNumber = formatKenyanPhoneNumber(driverEditForm.payoutNumber);
    if (!formattedPhone || !formattedPayoutNumber) {
      setDriverEditPhoneErrors({
        phone: formattedPhone ? '' : KENYAN_PHONE_ERROR,
        payoutNumber: formattedPayoutNumber ? '' : KENYAN_PHONE_ERROR,
      });
      return;
    }
    try {
      const response = await apiFetch(`/api/owner/drivers/${encodeURIComponent(selectedDriver.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...driverEditForm, phone: formattedPhone, payoutNumber: formattedPayoutNumber }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update driver');
      closeDriver();
      setReload((value)=>value+1);
      toast('Driver updated successfully','success');
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not update driver','error'); }
  }

  async function assignTractorToDriver(tractorId: string) {
    if (!selectedDriver) return;
    try {
      const response = await apiFetch(`/api/owner/drivers/${encodeURIComponent(selectedDriver.id)}/tractors/${encodeURIComponent(tractorId)}`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not assign tractor');
      closeDriver();
      setReload((value)=>value+1);
      toast('Tractor assigned successfully','success');
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not assign tractor','error'); }
  }

  async function removeTractorFromDriver() {
    if (!selectedDriver?.tractorId) return;
    try {
      const tractorId = selectedDriver.tractorId;
      const response = await apiFetch(`/api/owner/drivers/${encodeURIComponent(selectedDriver.id)}/tractors/${encodeURIComponent(tractorId)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not remove tractor assignment');
      closeDriver();
      setReload((value)=>value+1);
      toast('Tractor assignment removed','success');
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not remove tractor assignment','error'); }
  }

  async function toggleDriver() {
    if (!selectedDriver) return;
    try {
      const response = await apiFetch(`/api/owner/drivers/${encodeURIComponent(selectedDriver.id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selectedDriver.active ? 'SUSPENDED' : 'ACTIVE' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update driver');
      closeDriver();
      setReload((value)=>value+1);
      toast(selectedDriver.active?'Driver disabled':'Driver enabled','success');
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not update driver','error'); }
  }

  async function deleteDriver() {
    if (!selectedDriver) return;
    if (!window.confirm(`Delete driver ${selectedDriver.name}? This action cannot be undone.`)) return;
    try {
      const response = await apiFetch(`/api/owner/drivers/${encodeURIComponent(selectedDriver.id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete driver');
      closeDriver();
      setReload((value)=>value+1);
      toast('Driver deleted successfully','success');
    } catch (caught) { toast(caught instanceof Error?caught.message:'Could not delete driver','error'); }
  }

  async function submitDriver(event: React.FormEvent) {
    event.preventDefault();
    const formattedPhone = formatKenyanPhoneNumber(driverForm.phone);
    const formattedPayoutNumber = formatKenyanPhoneNumber(driverForm.payoutNumber);
    setDriverPhoneErrors({
      phone: formattedPhone ? '' : KENYAN_PHONE_ERROR,
      payoutNumber: formattedPayoutNumber ? '' : KENYAN_PHONE_ERROR,
    });
    if (!formattedPhone || !formattedPayoutNumber) return;
    setDriverSubmitting(true);
    try {
      const response = await apiFetch('/api/owner/drivers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ ...driverForm, phone: formattedPhone, payoutNumber: formattedPayoutNumber })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not add driver');
      closeAddDriver(); setReload((value)=>value+1); toast('Driver added successfully','success');
      setDriverForm({ name:'', phone:'', email:'', nationalId:'', licenceNumber:'', payoutNumber:'' });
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

  async function logout() {
    await logoutToLogin();
  }

  useEffect(() => {
    if (!addTractorOpen && !addDriverOpen && !tractorEditOpen && !driverDetailsOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setAddTractorOpen(false); setAddDriverOpen(false);
      setTractorEditOpen(false); setSelectedTractor(null); setTractorEditMode(false);
      setDriverDetailsOpen(false); setSelectedDriver(null); setDriverEditMode(false);
      const params = new URLSearchParams(window.location.search);
      params.delete('modal'); params.delete('open'); params.delete('id');
      window.history.pushState({ tab }, '', `${window.location.pathname}?${params.toString()}`);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addTractorOpen, addDriverOpen, tractorEditOpen, driverDetailsOpen, tab]);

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

  useEffect(() => {
    if (!tractorEditOpen || selectedTractor) return;
    const params = new URLSearchParams(window.location.search);
    const tractorId = params.get('id');
    const tractor = tractors.find((item) => item.id === tractorId);
    if (tractor) queueMicrotask(() => openTractor(tractor));
  }, [tractorEditOpen, selectedTractor, tractors]);

  useEffect(() => {
    if (!driverDetailsOpen || selectedDriver) return;
    const params = new URLSearchParams(window.location.search);
    const driverId = params.get('id');
    const driver = drivers.find((item) => item.id === driverId);
    if (driver) queueMicrotask(() => openDriver(driver));
  }, [driverDetailsOpen, selectedDriver, drivers]);

  const title = tab === 'overview' ? 'Overview' : tab === 'tractors' ? 'Tractors' : tab === 'drivers' ? 'Drivers' : tab === 'jobs' ? 'Jobs & earnings' : 'Profile';
  const firstName = name.trim().split(/\s+/)[0] || 'there';
  const paidJobs = jobs.filter((job) => job.status === 'PAID' || job.status === 'SPLIT_COMPLETED').length;
  const normalizedTractorSearch = tractorSearch.trim().toLowerCase();
  const visibleTractors = normalizedTractorSearch
    ? tractors.filter((tractor) => `${tractor.registrationPlate} ${tractor.make} ${tractor.model} ${tractor.nickname}`.toLowerCase().includes(normalizedTractorSearch))
    : tractors;
  const normalizedDriverSearch = driverSearch.trim().toLowerCase();
  const visibleDrivers = normalizedDriverSearch
    ? drivers.filter((driver) => `${driver.name} ${driver.phone} ${driver.licenceNumber} ${driver.nationalId}`.toLowerCase().includes(normalizedDriverSearch))
    : drivers;
  const normalizedJobSearch = jobSearch.trim().toLowerCase();
  const visibleJobs = normalizedJobSearch
    ? jobs.filter((job) => `${job.id} ${job.farmerName} ${job.driverName ?? ''} ${job.tractorRegistrationPlate ?? ''} ${job.status} ${job.acres}`.toLowerCase().includes(normalizedJobSearch))
    : jobs;

  if (ownerStatus !== 'APPROVED' && !error) {
    return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="OWNER" name={name || 'Tractor owner'} activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /><main className="grid min-h-dvh flex-1 place-items-center px-5"><section className="card max-w-md p-5 text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#FFEDD5] text-[#C2410C]"><Clock3 size={30}/></span><h1 className="mt-5 text-2xl font-semibold">Waiting for SACCO approval</h1><p className="mt-3 text-base leading-7 text-[#57534E]">Your request has been sent. You can use the app after the SACCO approves you.</p></section></main><BottomTabBar role="OWNER" activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /></div>;
  }

  return <div className="app-shell lg:flex lg:pl-[248px]"><SideNav role="OWNER" name={name || 'Tractor owner'} activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /><div className="min-w-0 flex-1"><AppHeader title={title} actionLabel={tab === 'tractors' ? 'Add tractor' : tab === 'drivers' ? 'Add driver' : undefined} onAction={()=>tab === 'tractors' ? openAddTractor() : tab === 'drivers' ? openAddDriver() : undefined} mobileSecondaryLabel={tab === 'profile' ? 'Log out' : undefined} onMobileSecondaryAction={tab === 'profile' ? logout : undefined} /><main className="mx-auto w-full max-w-[1600px] px-4 py-6 pb-32 sm:px-6 lg:px-8 lg:pb-8">
    {error ? <section className="card p-5 text-center"><p className="font-semibold text-[#B91C1C]">Could not load owner data</p><p className="mt-2 text-[#57534E]">{error}</p><button onClick={()=>setReload((value)=>value+1)} className="tap-button mx-auto mt-5 flex items-center gap-2 bg-[#C2410C] px-5 text-white"><RefreshCw size={18}/>Retry</button></section> : tab === 'overview' ? <>
      <section className="relative overflow-hidden rounded-[16px] bg-gradient-to-r from-[#9A3412] to-[#C2410C] px-6 py-6 text-white shadow-sm sm:px-8 sm:py-6"><div className="absolute -right-16 -top-20 h-48 w-48 rotate-12 rounded-[32px] border-[18px] border-[#FDBA74]/20"/><div className="relative"><p className="text-sm font-semibold text-[#FFEDD5]">Good morning, {firstName}</p><p className="mt-3 text-page-title font-semibold">{formatMoney(figures?.earningsThisMonth ?? 0)}</p><p className="mt-2 text-base text-[#FFEDD5]">{paidJobs} jobs paid this month</p></div></section>
      <div className="mt-6"><section className="card p-5 sm:p-5"><h2 className="text-xl font-semibold">Recent jobs</h2>{jobs.length===0?<div className="py-12 text-center"><Tractor className="mx-auto text-[#FDBA74]"/><p className="mt-3 text-base text-[#57534E]">No jobs have been recorded yet.</p></div>:<div className="mt-4 divide-y divide-[#E7E5E4]">{jobs.slice(0,6).map((job)=><JobCardRow key={job.id} job={job} amountLabel="Owner amount" amount={job.split.tractorOwner > 0 ? job.split.tractorOwner : Math.round(job.acres * 3100)}/>)}</div>}</section></div>
    </> : tab === 'tractors' ? <section className="card p-5 sm:p-5"><div className="relative"><input className="field-input pr-12" value={tractorSearch} onChange={(event)=>setTractorSearch(event.target.value)} placeholder="Search tractors"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{visibleTractors.length === 0 ? <div className="py-16 text-center"><Tractor className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No tractors found</p></div> : <div className="mt-5 grid gap-3 sm:grid-cols-2">{visibleTractors.map((tractor)=><article key={tractor.id} role="button" tabIndex={0} onClick={()=>openTractor(tractor)} onKeyDown={(event)=>{if(event.key==='Enter'||event.key===' ') {event.preventDefault(); openTractor(tractor);}}} className="cursor-pointer rounded-[12px] border border-[#E7E5E4] p-5 transition-colors hover:border-[#FDBA74]"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{tractor.registrationPlate}</p><p className="mt-1 text-sm text-[#57534E]">{tractor.make} {tractor.model} · {tractor.year || 'Year not provided'}</p><p className="mt-3 text-sm font-semibold text-[#9A3412]">{tractor.nickname}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${tractor.active?'bg-[#DCFCE7] text-[#15803D]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{tractor.active?'Active':'Disabled'}</span></div></article>)}</div>}</section> : tab === 'drivers' ? <section className="card p-5 sm:p-5"><div className="relative"><input className="field-input pr-12" value={driverSearch} onChange={(event)=>setDriverSearch(event.target.value)} placeholder="Search drivers"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{visibleDrivers.length===0?<div className="py-16 text-center"><Users className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No drivers found</p></div>:<div className="mt-5 space-y-3">{visibleDrivers.map((driver)=><article key={driver.id} role="button" tabIndex={0} onClick={()=>openDriver(driver)} onKeyDown={(event)=>{if(event.key==='Enter'||event.key===' ') {event.preventDefault(); openDriver(driver);}}} className="cursor-pointer rounded-[12px] border border-[#E7E5E4] p-5 transition-colors hover:border-[#FDBA74]"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{driver.name}</p><p className="mt-1 text-sm text-[#57534E]">{driver.phone}</p><p className="mt-1 text-sm text-[#57534E]">{driver.tractorId?'Assigned to a tractor':'Not assigned'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${driver.active?'bg-[#DCFCE7] text-[#15803D]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{driver.active?'Active':'Disabled'}</span></div></article>)}</div>}</section>             : tab === 'jobs' ? <section className="card p-5 sm:p-5"><div className="relative"><input type="search" aria-label="Search jobs" className="field-input pr-12" value={jobSearch} onChange={(event)=>setJobSearch(event.target.value)} placeholder="Search jobs"/><Search className="pointer-events-none absolute right-4 top-4 text-[#57534E]" size={20} aria-hidden="true"/></div>{jobs.length===0?<div className="py-16 text-center"><Clock3 className="mx-auto text-[#FDBA74]"/><p className="mt-3 font-semibold">No jobs recorded yet</p></div>:visibleJobs.length===0?<div className="py-16 text-center"><Search className="mx-auto text-[#FDBA74]" aria-hidden="true"/><p className="mt-3 font-semibold">No jobs found</p></div>:<div className="mt-5 divide-y divide-[#E7E5E4]">{visibleJobs.map((job)=><JobCardRow key={job.id} job={job} amountLabel="Owner amount" amount={job.split.tractorOwner > 0 ? job.split.tractorOwner : Math.round(job.acres * 3100)}/>)}</div>}</section> : null}
    {tab === 'profile' && <AccountProfile name={name} role="Tractor owner" username={username} email={email} phone={phone} partyId={partyId} nationalId={nationalId} payoutNumber={payoutNumber} status={ownerStatus === 'APPROVED' ? 'Active' : ownerStatus}/>}
  {selectedDriver && driverDetailsOpen && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#431407]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="driver-details-title" onClick={closeDriver}>
      <div onClick={(event)=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[16px] bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-sm font-semibold text-[#9A3412]">Driver details</p><h2 id="driver-details-title" className="mt-1 text-xl font-semibold">{selectedDriver.name}</h2></div>
          <button type="button" onClick={closeDriver} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#D6D3D1] text-lg" aria-label="Close driver details">×</button>
        </div>
        {!driverEditMode ? (
          <>
            <dl className="mt-5 grid gap-3 rounded-[12px] border border-[#E7E5E4] p-4">
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Phone</dt><dd className="font-semibold">{selectedDriver.phone}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Email</dt><dd className="break-all font-semibold">{selectedDriver.email || 'Not provided'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">National ID</dt><dd className="font-semibold">{selectedDriver.nationalId || 'Not provided'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Licence number</dt><dd className="font-semibold">{selectedDriver.licenceNumber || 'Not provided'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">M-Pesa payout</dt><dd className="font-semibold">{selectedDriver.payoutNumber || 'Not provided'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Tractor</dt><dd className="font-semibold">{selectedDriver.tractorId ? tractors.find((tractor)=>tractor.id===selectedDriver.tractorId)?.registrationPlate || selectedDriver.tractorId : 'Not assigned'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Status</dt><dd><span className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedDriver.active?'bg-[#DCFCE7] text-[#15803D]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{selectedDriver.active?'Active':'Disabled'}</span></dd></div>
            </dl>
            <div className="mt-4 rounded-[12px] border border-[#E7E5E4] p-4">
              <p className="text-sm font-semibold">Tractor assignment</p>
              {selectedDriver.tractorId ? (
                <>
                  <p className="mt-2 text-sm text-[#57534E]">{tractors.find((tractor)=>tractor.id===selectedDriver.tractorId)?.registrationPlate || selectedDriver.tractorId}</p>
                  <button type="button" onClick={()=>void removeTractorFromDriver()} className="tap-button mt-3 w-full border border-[#A16207] text-[#A16207]">Remove tractor assignment</button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm text-[#57534E]">No tractor assigned</p>
                  <div className="mt-3 grid gap-2">{tractors.filter((tractor)=>tractor.active).map((tractor)=><button type="button" key={tractor.id} onClick={()=>void assignTractorToDriver(tractor.id)} className="tap-button w-full border border-[#C2410C] text-[#C2410C]">Assign {tractor.registrationPlate}</button>)}</div>
                </>
              )}
            </div>
            <button type="button" onClick={()=>setDriverEditMode(true)} className="tap-button mt-4 w-full bg-[#C2410C] text-white">Edit driver</button>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button type="button" onClick={()=>void toggleDriver()} className="tap-button border border-[#A16207] text-[#A16207]">{selectedDriver.active?'Disable driver':'Enable driver'}</button>
              <button type="button" onClick={()=>void deleteDriver()} className="tap-button border border-[#B91C1C] text-[#B91C1C]">Delete driver</button>
            </div>
          </>
        ) : (
          <form onSubmit={(event)=>{event.preventDefault();void updateDriver();}} className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Full name<input required className="field-input mt-2" value={driverEditForm.name} onChange={(event)=>setDriverEditForm((value)=>({...value,name:event.target.value}))}/></label>
            <div>
              <label htmlFor="driver-edit-phone" className="text-sm font-semibold">Phone<input id="driver-edit-phone" required type="tel" inputMode="tel" autoComplete="tel" className="field-input mt-2" value={driverEditForm.phone} onChange={(event)=>{const phone=event.target.value;setDriverEditForm((value)=>({...value,phone}));setDriverEditPhoneErrors((value)=>({...value,phone:value.phone?getKenyanPhoneNumberError(phone):''}));}} onBlur={()=>setDriverEditPhoneErrors((value)=>({...value,phone:getKenyanPhoneNumberError(driverEditForm.phone)}))} aria-invalid={Boolean(driverEditPhoneErrors.phone)} aria-describedby={driverEditPhoneErrors.phone?'driver-edit-phone-error':undefined}/></label>
              {driverEditPhoneErrors.phone&&<p id="driver-edit-phone-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{driverEditPhoneErrors.phone}</p>}
            </div>
            <label className="text-sm font-semibold">National ID<input className="field-input mt-2" value={driverEditForm.nationalId} onChange={(event)=>setDriverEditForm((value)=>({...value,nationalId:event.target.value}))}/></label>
            <label className="text-sm font-semibold">Licence number<input className="field-input mt-2" value={driverEditForm.licenceNumber} onChange={(event)=>setDriverEditForm((value)=>({...value,licenceNumber:event.target.value}))}/></label>
            <div className="sm:col-span-2">
              <label htmlFor="driver-edit-payout" className="text-sm font-semibold">M-Pesa payout<input id="driver-edit-payout" required type="tel" inputMode="tel" autoComplete="tel" className="field-input mt-2" value={driverEditForm.payoutNumber} onChange={(event)=>{const payoutNumber=event.target.value;setDriverEditForm((value)=>({...value,payoutNumber}));setDriverEditPhoneErrors((value)=>({...value,payoutNumber:value.payoutNumber?getKenyanPhoneNumberError(payoutNumber):''}));}} onBlur={()=>setDriverEditPhoneErrors((value)=>({...value,payoutNumber:getKenyanPhoneNumberError(driverEditForm.payoutNumber)}))} aria-invalid={Boolean(driverEditPhoneErrors.payoutNumber)} aria-describedby={driverEditPhoneErrors.payoutNumber?'driver-edit-payout-error':undefined}/></label>
              {driverEditPhoneErrors.payoutNumber&&<p id="driver-edit-payout-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{driverEditPhoneErrors.payoutNumber}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <button type="button" onClick={()=>setDriverEditMode(false)} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button>
              <button type="submit" className="tap-button bg-[#C2410C] text-white">Update driver</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )}
  {selectedTractor && tractorEditOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#431407]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="tractor-details-title" onClick={closeTractor}><div onClick={(event)=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[16px] bg-white p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-[#9A3412]">Tractor details</p><h2 id="tractor-details-title" className="mt-1 text-xl font-semibold">{selectedTractor.registrationPlate}</h2></div><button type="button" onClick={closeTractor} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#D6D3D1] text-lg" aria-label="Close tractor details">×</button></div>{!tractorEditMode ? <><dl className="mt-5 grid gap-3 rounded-[12px] border border-[#E7E5E4] p-4"><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Registration</dt><dd className="font-semibold">{selectedTractor.registrationPlate}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Nickname</dt><dd className="font-semibold">{selectedTractor.nickname || 'Not provided'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Make</dt><dd className="font-semibold">{selectedTractor.make || 'Not provided'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Model</dt><dd className="font-semibold">{selectedTractor.model || 'Not provided'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Year</dt><dd className="font-semibold">{selectedTractor.year || 'Not provided'}</dd></div><div><dt className="text-sm text-[#57534E]">Notes</dt><dd className="mt-1 font-semibold">{selectedTractor.notes || 'No notes'}</dd></div><div className="flex justify-between gap-4"><dt className="text-sm text-[#57534E]">Status</dt><dd><span className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedTractor.active?'bg-[#DCFCE7] text-[#15803D]':'bg-[#FEE2E2] text-[#B91C1C]'}`}>{selectedTractor.active?'Active':'Disabled'}</span></dd></div></dl><button type="button" onClick={()=>setTractorEditMode(true)} className="tap-button mt-4 w-full bg-[#C2410C] text-white">Edit tractor</button><div className="mt-3 grid grid-cols-2 gap-3"><button type="button" onClick={()=>void toggleTractor()} className="tap-button border border-[#A16207] text-[#A16207]">{selectedTractor.active?'Disable tractor':'Enable tractor'}</button><button type="button" onClick={()=>void deleteTractor()} className="tap-button border border-[#B91C1C] text-[#B91C1C]">Delete tractor</button></div></> : <><form onSubmit={(event)=>{event.preventDefault(); void updateTractor();}} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Registration<input required className="field-input mt-2" value={tractorEditForm.registration} onChange={(event)=>setTractorEditForm((value)=>({...value,registration:event.target.value}))}/></label><label className="text-sm font-semibold">Nickname<input required className="field-input mt-2" value={tractorEditForm.nickname} onChange={(event)=>setTractorEditForm((value)=>({...value,nickname:event.target.value}))}/></label><label className="text-sm font-semibold">Make<input className="field-input mt-2" value={tractorEditForm.make} onChange={(event)=>setTractorEditForm((value)=>({...value,make:event.target.value}))}/></label><label className="text-sm font-semibold">Model<input className="field-input mt-2" value={tractorEditForm.model} onChange={(event)=>setTractorEditForm((value)=>({...value,model:event.target.value}))}/></label><label className="text-sm font-semibold sm:col-span-2">Year<input type="number" min="1900" max="2100" className="field-input mt-2" value={tractorEditForm.year} onChange={(event)=>setTractorEditForm((value)=>({...value,year:event.target.value}))}/></label><label className="text-sm font-semibold sm:col-span-2">Notes<textarea className="field-input mt-2 min-h-24 resize-y" value={tractorEditForm.notes} onChange={(event)=>setTractorEditForm((value)=>({...value,notes:event.target.value}))}/></label><div className="grid grid-cols-2 gap-3 sm:col-span-2"><button type="button" onClick={()=>setTractorEditMode(false)} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button><button type="submit" className="tap-button bg-[#C2410C] text-white">Update tractor</button></div></form></>}</div></div>}
  {addDriverOpen && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#431407]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="add-driver-title" onClick={closeAddDriver}>
      <div onClick={(event)=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[16px] bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-sm font-semibold text-[#9A3412]">Driver details</p><h2 id="add-driver-title" className="mt-1 text-2xl font-semibold">Add driver</h2></div>
          <button type="button" onClick={closeAddDriver} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#D6D3D1] text-lg" aria-label="Close add driver">×</button>
        </div>
        <form onSubmit={submitDriver} className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Full name<input required className="field-input mt-2" value={driverForm.name} onChange={(event)=>setDriverForm((value)=>({...value,name:event.target.value}))} placeholder="Peter Driver"/></label>
          <div>
            <label htmlFor="driver-phone" className="text-sm font-semibold">Phone<input id="driver-phone" required type="tel" inputMode="tel" autoComplete="tel" className="field-input mt-2" value={driverForm.phone} onChange={(event)=>{const phone=event.target.value;setDriverForm((value)=>({...value,phone}));setDriverPhoneErrors((value)=>({...value,phone:value.phone?getKenyanPhoneNumberError(phone):''}));}} onBlur={()=>setDriverPhoneErrors((value)=>({...value,phone:getKenyanPhoneNumberError(driverForm.phone)}))} aria-invalid={Boolean(driverPhoneErrors.phone)} aria-describedby={driverPhoneErrors.phone?'driver-phone-error':undefined}/></label>
            {driverPhoneErrors.phone&&<p id="driver-phone-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{driverPhoneErrors.phone}</p>}
          </div>
          <label className="text-sm font-semibold sm:col-span-2">Email<input required type="email" className="field-input mt-2" value={driverForm.email} onChange={(event)=>setDriverForm((value)=>({...value,email:event.target.value}))} placeholder="driver@example.com"/></label>
          <label className="text-sm font-semibold">National ID<input className="field-input mt-2" value={driverForm.nationalId} onChange={(event)=>setDriverForm((value)=>({...value,nationalId:event.target.value}))} placeholder="12345678"/></label>
          <label className="text-sm font-semibold">Licence number<input className="field-input mt-2" value={driverForm.licenceNumber} onChange={(event)=>setDriverForm((value)=>({...value,licenceNumber:event.target.value}))} placeholder="DL-44521"/></label>
          <div className="sm:col-span-2">
            <label htmlFor="driver-payout" className="text-sm font-semibold">M-Pesa payout number<input id="driver-payout" required type="tel" inputMode="tel" autoComplete="tel" className="field-input mt-2" value={driverForm.payoutNumber} onChange={(event)=>{const payoutNumber=event.target.value;setDriverForm((value)=>({...value,payoutNumber}));setDriverPhoneErrors((value)=>({...value,payoutNumber:value.payoutNumber?getKenyanPhoneNumberError(payoutNumber):''}));}} onBlur={()=>setDriverPhoneErrors((value)=>({...value,payoutNumber:getKenyanPhoneNumberError(driverForm.payoutNumber)}))} aria-invalid={Boolean(driverPhoneErrors.payoutNumber)} aria-describedby={driverPhoneErrors.payoutNumber?'driver-payout-error':undefined}/></label>
            {driverPhoneErrors.payoutNumber&&<p id="driver-payout-error" role="alert" className="mt-1 text-xs font-medium text-red-800">{driverPhoneErrors.payoutNumber}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <button type="button" onClick={closeAddDriver} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button>
            <button disabled={driverSubmitting||!driverForm.name||!driverForm.phone||!driverForm.email||!driverForm.payoutNumber} className="tap-button bg-[#C2410C] text-white disabled:opacity-50">{driverSubmitting?'Adding...':'Add driver'}</button>
          </div>
        </form>
      </div>
    </div>
  )}
  {addTractorOpen&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-[#431407]/50 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="add-tractor-title" onClick={closeAddTractor}><div onClick={(event)=>event.stopPropagation()} className="w-full max-w-lg rounded-t-[16px] bg-white p-5 sm:rounded-[16px]"><p className="text-sm font-semibold text-[#9A3412]">Tractor details</p><h2 id="add-tractor-title" className="mt-1 text-2xl font-semibold">Add tractor</h2><form onSubmit={submitTractor} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Registration<input required className="field-input mt-2" value={tractorForm.registration} onChange={(event)=>setTractorForm((value)=>({...value,registration:event.target.value}))} placeholder="KDA 123A"/></label><label className="text-sm font-semibold">Nickname<input required className="field-input mt-2" value={tractorForm.nickname} onChange={(event)=>setTractorForm((value)=>({...value,nickname:event.target.value}))} placeholder="Red tractor"/></label><label className="text-sm font-semibold">Make<input className="field-input mt-2" value={tractorForm.make} onChange={(event)=>setTractorForm((value)=>({...value,make:event.target.value}))} placeholder="New Holland"/></label><label className="text-sm font-semibold">Model<input className="field-input mt-2" value={tractorForm.model} onChange={(event)=>setTractorForm((value)=>({...value,model:event.target.value}))} placeholder="TT75"/></label><label className="text-sm font-semibold sm:col-span-2">Year<input className="field-input mt-2" type="number" min="1900" value={tractorForm.year} onChange={(event)=>setTractorForm((value)=>({...value,year:event.target.value}))} placeholder="2024"/></label><label className="text-sm font-semibold sm:col-span-2">Notes<textarea className="field-input mt-2 min-h-24 resize-y" value={tractorForm.notes} onChange={(event)=>setTractorForm((value)=>({...value,notes:event.target.value}))} placeholder="Optional notes"/></label><div className="grid grid-cols-2 gap-3 sm:col-span-2"><button type="button" onClick={closeAddTractor} className="tap-button border border-[#D6D3D1] bg-white">Cancel</button><button disabled={tractorSubmitting||!tractorForm.registration||!tractorForm.nickname} className="tap-button bg-[#C2410C] text-white disabled:opacity-50">{tractorSubmitting?'Adding...':'Add tractor'}</button></div></form></div></div>}
  </main></div><BottomTabBar role="OWNER" activeTab={tab} onNavigate={(value)=>navigateTab(value as OwnerTab)} /></div>;
}
