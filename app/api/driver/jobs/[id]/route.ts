import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  const { id } = await params;
  return NextResponse.json({ job: await farmApi.getJobStatus(id) });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'DRIVER') return NextResponse.json({ error: 'Driver access required' }, { status: 403 });
  const { id } = await params;
  return NextResponse.json({ job: await farmApi.rePromptJob(id) });
}
