import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function POST(request: NextRequest) {
  try {
    await farmApi.logout(request.cookies.get('payassure-access-token')?.value || '');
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
