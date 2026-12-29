'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BriefcaseBusiness, ClipboardCheck, ChevronRight, LayoutDashboard, LogOut, Sprout, Tractor, UserRound, Users } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api/browser';

export default function SideNav({ role, name, activeTab, onNavigate }: { role: 'SACCO' | 'OWNER' | 'DRIVER'; name: string; activeTab?: string; onNavigate?: (tab: string) => void }) {
  const router = useRouter();
  const toast = useToast();
  const base = role === 'SACCO' ? '/sacco' : role === 'DRIVER' ? '/driver' : '/owner';
  const roleLabel = role === 'SACCO' ? 'SACCO' : role === 'DRIVER' ? 'Driver' : 'Tractor owner';
  const items = role === 'SACCO'
    ? [{tab:'overview',label:'Overview',icon:LayoutDashboard},{tab:'farmers',label:'Farmers',icon:Users},{tab:'owners',label:'Tractor owners',icon:Sprout},{tab:'jobs',label:'Jobs',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}]
    : role === 'DRIVER'
      ? [{tab:'new-job',label:'New job',icon:ClipboardCheck},{tab:'today',label:'Today',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}]
      : [{tab:'overview',label:'Overview',icon:LayoutDashboard},{tab:'tractors',label:'Tractors',icon:Tractor},{tab:'drivers',label:'Drivers',icon:Users},{tab:'jobs',label:'Jobs & earnings',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}];

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    toast('Logged out successfully', 'success');
    router.push('/');
    router.refresh();
  }

  return (
    <aside className="fixed inset-y-0 left-0 hidden h-dvh w-[248px] shrink-0 bg-[#431407] px-4 py-5 lg:flex lg:flex-col">
      <Link href={base} className="flex items-center gap-3 px-2 text-white">
        <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#F97316] text-white"><Sprout size={25}/></span>
        <span><b className="block text-base">PayAssure</b><span className="block text-sm text-[#FFEDD5]">Farm App</span></span>
      </Link>
      <nav className="mt-10 space-y-2">
        {items.map(({tab,label,icon:Icon})=>{
          const active = activeTab ? activeTab === tab : tab === items[0].tab;
          return <button key={tab} type="button" onClick={()=>onNavigate?.(tab)} className={`flex min-h-10 w-full items-center gap-3 rounded-[12px] px-3 text-base font-semibold ${active ? 'bg-[#C2410C] text-white' : 'text-[#FFF8F1] hover:bg-[#9A3412]'}`}><Icon size={20}/>{label}</button>;
        })}
      </nav>
      <div className="mt-auto border-t border-[#FDBA74]/30 pt-4 text-white">
        <button type="button" onClick={()=>onNavigate?.('profile')} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left hover:bg-[#9A3412]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F97316] text-sm font-semibold">{name.trim().split(/\s+/).map((part)=>part[0]).join('').slice(0,2).toUpperCase() || 'PA'}</span>
          <span className="min-w-0 flex-1"><b className="block truncate text-sm">{name}</b><span className="block text-xs text-[#FFEDD5]">{roleLabel}</span></span>
          <ChevronRight size={18} className="text-[#FDBA74]"/>
        </button>
        <button onClick={logout} className="mt-2 flex min-h-10 w-full items-center gap-3 rounded-[12px] px-3 text-sm font-semibold text-[#FFF8F1] hover:bg-[#9A3412]"><LogOut size={18}/>Log out</button>
      </div>
    </aside>
  );
}
