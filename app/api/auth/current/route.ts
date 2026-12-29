import { NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET() {
  return NextResponse.json({ user: await farmApi.getCurrentUser() });
}
