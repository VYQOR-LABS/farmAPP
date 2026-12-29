import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({})) as { refreshToken?: string };
    const refreshToken = body.refreshToken || request.cookies.get('payassure-refresh-token')?.value;
    if (!refreshToken) return NextResponse.json({
      errorCode: 'INVALID_OR_EXPIRED_ACCESS_TOKEN',
      message: 'Refresh session not found.',
    }, { status: 401 });

    const result = await farmApi.refreshSession(refreshToken);
    const response = NextResponse.json(result);
    if (result.accessToken) response.cookies.set('payassure-access-token', result.accessToken, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.refreshToken) response.cookies.set('payassure-refresh-token', result.refreshToken, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.user.role) response.cookies.set('payassure-role', result.user.role, { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.user.partyId) response.cookies.set('payassure-party-id', result.user.partyId, { httpOnly: true, sameSite: 'lax', path: '/' });
    response.cookies.set('payassure-home', result.user.home || 'not_allowed', { httpOnly: true, sameSite: 'lax', path: '/' });
    if (result.user.name) response.cookies.set('payassure-user', encodeURIComponent(result.user.name), { httpOnly: true, sameSite: 'lax', path: '/' });
    return response;
  } catch (error) {
    return NextResponse.json({
      errorCode: 'INVALID_OR_EXPIRED_ACCESS_TOKEN',
      message: error instanceof Error ? error.message : 'Session refresh failed.',
    }, { status: 401 });
  }
}
