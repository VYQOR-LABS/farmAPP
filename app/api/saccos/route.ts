import { NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export const instant = false;

export async function GET() {
  try {
    return NextResponse.json({ saccos: await farmApi.listRegisteredSaccos() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Sacco listing unavailable' }, { status: 501 });
  }
}
