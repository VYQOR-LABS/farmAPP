import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { ApiRequestError } from '@/lib/api/http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.email || !body.otp || !body.newPassword) return NextResponse.json({ error: 'Complete every field.' }, { status: 400 });
    if (body.newPassword.length < 8) return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    const result = await farmApi.resetPassword({ email: body.email, otp: body.otp, newPassword: body.newPassword });
    return NextResponse.json(result);
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not reset password.' }, { status });
  }
}
