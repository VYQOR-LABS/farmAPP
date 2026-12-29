import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.ownerId) return NextResponse.json({ jobs: [] });
  return NextResponse.json({ jobs: await farmApi.listOwnerJobs(user.ownerId) });
}
