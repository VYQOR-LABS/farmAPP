import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get('payassure-access-token')?.value;
  const refreshToken = request.cookies.get('payassure-refresh-token')?.value;
  return NextResponse.json({ hasSession: Boolean(accessToken || refreshToken) });
}
