import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  return NextResponse.json({ rateCard: await farmApi.getRateCard() });
}
