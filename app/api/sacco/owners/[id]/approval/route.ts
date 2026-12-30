import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function getErrorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 400;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') {
    return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid approval decision' }, { status: 400 });
  }
  const decision = (body as Record<string, unknown>).decision;
  if (decision !== 'APPROVED' && decision !== 'REJECTED') {
    return NextResponse.json({ error: 'Invalid approval decision' }, { status: 400 });
  }

  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const { id } = await params;
    const owner = decision === 'APPROVED'
      ? await farmApi.approveOwner(user.saccoId, id)
      : await farmApi.rejectOwner(user.saccoId, id);
    return NextResponse.json({ owner });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not update owner approval' },
      { status: getErrorStatus(error) },
    );
  }
}
