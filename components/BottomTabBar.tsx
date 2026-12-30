'use client';

import { BriefcaseBusiness, ClipboardCheck, LayoutDashboard, Sprout, Tractor, UserRound, Users } from 'lucide-react';

export default function BottomTabBar({ role, activeTab, onNavigate }: { role: 'SACCO' | 'OWNER' | 'DRIVER'; activeTab?: string; onNavigate?: (tab: string) => void }) {
  const tabs = role === 'SACCO'
    ? [{tab:'overview',label:'Overview',icon:LayoutDashboard},{tab:'farmers',label:'Farmers',icon:Users},{tab:'owners',label:'Owners',icon:Sprout},{tab:'jobs',label:'Jobs',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}]
    : role === 'OWNER'
      ? [{tab:'overview',label:'Overview',icon:LayoutDashboard},{tab:'tractors',label:'Tractors',icon:Tractor},{tab:'drivers',label:'Drivers',icon:Users},{tab:'jobs',label:'Jobs',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}]
      : [{tab:'new-job',label:'New job',icon:ClipboardCheck},{tab:'today',label:'Today',icon:BriefcaseBusiness},{tab:'profile',label:'Profile',icon:UserRound}];

  return <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E5E4] bg-white px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 lg:hidden" aria-label="Dashboard navigation"><div className={`mx-auto grid ${tabs.length===3?'max-w-md grid-cols-3':tabs.length===5?'max-w-xl grid-cols-5':'grid-cols-4'}`}>{tabs.map(({tab,label,icon:Icon})=>{const active=activeTab===tab;return <button key={tab} type="button" data-no-button-loading="true" onClick={()=>onNavigate?.(tab)} className={`flex min-h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold ${active?'bg-[#FFEDD5] text-[#C2410C]':'text-[#57534E]'}`}><Icon size={21}/><span className="mt-1">{label}</span></button>})}</div></nav>;
}
