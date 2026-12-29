import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.saccoId) return NextResponse.json({ jobs: [] });
  return NextResponse.json({ jobs: await farmApi.listSaccoJobs(user.saccoId) });
}
