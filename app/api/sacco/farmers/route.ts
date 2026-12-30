import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function getErrorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 400;
}

export async function POST(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  let body: { name?: unknown; phone?: unknown; location?: unknown; nationalId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (typeof body.name !== 'string' || typeof body.phone !== 'string' || !body.name.trim() || !body.phone.trim()) {
    return NextResponse.json({ error: 'Farmer name and phone are required' }, { status: 400 });
  }
  if ((body.location !== undefined && typeof body.location !== 'string') || (body.nationalId !== undefined && typeof body.nationalId !== 'string')) {
    return NextResponse.json({ error: 'Location and national ID must be text' }, { status: 400 });
  }
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const farmer = await farmApi.registerFarmer({
      saccoId: user.saccoId,
      name: body.name,
      phone: body.phone,
      location: body.location ?? '',
      nationalId: body.nationalId ?? '',
    });
    return NextResponse.json({ farmer }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not register farmer' }, { status: getErrorStatus(error) });
  }
}

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const search = request.nextUrl.searchParams.get('search') ?? '';
    const includeInactive = request.nextUrl.searchParams.get('includeInactive') === 'true';
    const farmers = await farmApi.listSaccoFarmers(user.saccoId, search, includeInactive);
    return NextResponse.json({ farmers });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load farmers' },
      { status: getErrorStatus(error) },
    );
  }
}
