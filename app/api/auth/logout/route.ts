import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({})) as { refreshToken?: string };
    const refreshToken = body.refreshToken || request.cookies.get('payassure-refresh-token')?.value || '';
    await farmApi.logout(refreshToken);
  } catch {
    // Clear the local session even if the remote token is already revoked.
  }
  const response = NextResponse.json({ message: 'Logged out successfully', loggedOut: true });
  response.cookies.delete('payassure-role');
  response.cookies.delete('payassure-user');
  response.cookies.delete('payassure-access-token');
  response.cookies.delete('payassure-party-id');
  response.cookies.delete('payassure-refresh-token');
  response.cookies.delete('payassure-home');
  response.cookies.delete('payassure-email');
  return response;
}
