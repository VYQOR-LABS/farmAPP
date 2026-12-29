import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { ApiRequestError } from '@/lib/api/http';

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  try {
    return NextResponse.json({ rateCard: await farmApi.getRateCard() });
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : 400;
    return NextResponse.json({
      errorCode: error instanceof ApiRequestError ? error.errorCode : undefined,
      message: error instanceof Error ? error.message : 'Could not load the rate card.',
    }, { status });
  }
}
