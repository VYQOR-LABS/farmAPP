import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { ApiRequestError } from '@/lib/api/http';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.email || !body.password) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
    const result = await farmApi.login({ email: body.email, password: body.password });
    const response = NextResponse.json(result);
    response.cookies.set('payassure-role', result.user.role, { httpOnly: true, sameSite: 'lax', path: '/' });
    response.cookies.set('payassure-home', result.user.home || 'not_allowed', { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.accessToken) response.cookies.set('payassure-access-token', result.accessToken, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.refreshToken) response.cookies.set('payassure-refresh-token', result.refreshToken, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.user.partyId) response.cookies.set('payassure-party-id', result.user.partyId, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (body.email) response.cookies.set('payassure-email', body.email, { httpOnly: true, sameSite: 'lax', path: '/' });
    response.cookies.set('payassure-user', encodeURIComponent(result.user.name), { httpOnly: true, sameSite: 'lax', path: '/' });
    return response;
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : 401;
    return NextResponse.json({
      errorCode: error instanceof ApiRequestError ? error.errorCode : undefined,
      message: error instanceof Error ? error.message : 'Login failed.',
    }, { status });
  }
}
