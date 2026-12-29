import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  const body = await request.json();
  if (!body.id || !['APPROVED','REJECTED'].includes(body.decision)) return NextResponse.json({ error: 'Invalid approval decision.' }, { status: 400 });
  try { const owner = body.decision === 'REJECTED' ? await farmApi.rejectOwner(body.id) : await farmApi.approveOwner(body.id); return NextResponse.json({ owner }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update owner.' }, { status: 400 }); }
}

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.saccoId) return NextResponse.json({ owners: [] });
  return NextResponse.json({ owners: await farmApi.listSaccoOwners(user.saccoId) });
}
