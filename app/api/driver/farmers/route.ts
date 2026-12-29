import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  const user = await farmApi.getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Sign in again' }, { status: 401 });
  const search = request.nextUrl.searchParams.get('search') ?? '';
  return NextResponse.json({ farmers: await farmApi.listAvailableFarmers(user.id, search) });
}
