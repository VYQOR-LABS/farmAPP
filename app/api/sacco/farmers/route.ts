import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  const body = await request.json();
  const user = await farmApi.getCurrentUser();
  if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
  try {
    const farmer = await farmApi.registerFarmer({ saccoId: user.saccoId, name: body.name, phone: body.phone, location: body.location || '', nationalId: body.nationalId || '' });
    return NextResponse.json({ farmer }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not register farmer' }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user?.saccoId) return NextResponse.json({ farmers: [] });
  const search = request.nextUrl.searchParams.get('search') ?? '';
  return NextResponse.json({ farmers: await farmApi.listSaccoFarmers(user.saccoId, search) });
}
