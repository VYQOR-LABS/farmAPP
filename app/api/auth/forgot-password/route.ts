import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { ApiRequestError } from '@/lib/api/http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.email) return NextResponse.json({ error: 'Enter your email address.' }, { status: 400 });
    const result = await farmApi.forgotPassword({ email: body.email });
    return NextResponse.json(result);
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not send reset email.' }, { status });
  }
}
