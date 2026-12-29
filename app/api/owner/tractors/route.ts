import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const body = await request.json();
  const user = await farmApi.getCurrentUser();
  if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
  try {
    const tractor = await farmApi.createTractor({ ownerId: user.ownerId, registrationPlate: body.registration, make: body.make || '', model: body.model || '', year: Number(body.year) || 0, nickname: body.nickname || '', notes: body.notes || '' });
    return NextResponse.json({ tractor }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not add tractor' }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.ownerId) return NextResponse.json({ tractors: [] });
  return NextResponse.json({ tractors: await farmApi.listOwnerTractors(user.ownerId) });
}
