import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const body = await request.json();
  const user = await farmApi.getCurrentUser();
  if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
  if (!body.email) return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
  try {
    const driver = await farmApi.createDriver({ ownerId: user.ownerId, name: body.name, phone: body.phone, email: body.email, nationalId: body.nationalId || '', licenceNumber: body.licenceNumber || '', payoutNumber: body.payoutNumber || body.mpesaPayoutNumber || body.phone });
    return NextResponse.json({ driver }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not add driver' }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.ownerId) return NextResponse.json({ drivers: [] });
  return NextResponse.json({ drivers: await farmApi.listOwnerDrivers(user.ownerId) });
}
