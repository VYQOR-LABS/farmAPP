import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in again' }, { status: 401 });
  return NextResponse.json({ jobs: await farmApi.listTodayJobs(user.id) });
}

export async function POST(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  const body = await request.json();
  if (!body.farmerPhone || !Number.isInteger(Number(body.acres)) || Number(body.acres) <= 0 || !body.tractorId || !body.driverId) return NextResponse.json({ error: 'Choose a farmer, tractor, and a whole number of acres.' }, { status: 400 });
  try {
    const idempotencyKey = typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim() ? body.idempotencyKey.trim() : randomUUID();
    const result = await farmApi.createAndPromptJob({ driverId: body.driverId, tractorId: body.tractorId, farmerPhone: body.farmerPhone, acres: Number(body.acres), idempotencyKey });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not prompt the farmer.' }, { status: 400 });
  }
}
