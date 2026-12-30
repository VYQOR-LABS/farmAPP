import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function getErrorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 400;
}

export async function POST(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid approval decision.' }, { status: 400 });
  }
  const approval = body as Record<string, unknown>;
  if (typeof approval.id !== 'string' || (approval.decision !== 'APPROVED' && approval.decision !== 'REJECTED')) {
    return NextResponse.json({ error: 'Invalid approval decision.' }, { status: 400 });
  }
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const owner = approval.decision === 'REJECTED'
      ? await farmApi.rejectOwner(user.saccoId, approval.id)
      : await farmApi.approveOwner(user.saccoId, approval.id);
    return NextResponse.json({ owner });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not update owner.' },
      { status: getErrorStatus(error) },
    );
  }
}

export async function GET(request: NextRequest) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    return NextResponse.json({ owners: await farmApi.listSaccoOwners(user.saccoId) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load owners.' },
      { status: getErrorStatus(error) },
    );
  }
}
