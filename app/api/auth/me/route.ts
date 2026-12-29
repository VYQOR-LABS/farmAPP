import { NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET() {
  try {
    const user = await farmApi.getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not load profile.' }, { status: 500 });
  }
}
