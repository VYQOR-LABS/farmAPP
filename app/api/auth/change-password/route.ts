import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { ApiRequestError } from '@/lib/api/http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.currentPassword || !body.newPassword) return NextResponse.json({ error: 'Complete every field.' }, { status: 400 });
    if (body.newPassword.length < 8) return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    if (body.newPassword === body.currentPassword) return NextResponse.json({ error: 'New password must differ from the current password.' }, { status: 400 });
    const result = await farmApi.changePassword({ currentPassword: body.currentPassword, newPassword: body.newPassword });
    const response = NextResponse.json({ message: 'Password changed successfully. Please log in again.', ...result });
    for (const cookie of ['payassure-role','payassure-user','payassure-access-token','payassure-party-id','payassure-refresh-token','payassure-home','payassure-email']) response.cookies.delete(cookie);
    return response;
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not change password.' }, { status });
  }
}
