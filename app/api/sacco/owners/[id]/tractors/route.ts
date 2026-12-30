import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function getErrorStatus(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 400;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') {
    return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  }

  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) {
      return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    }

    const { id } = await params;
    const owners = await farmApi.listSaccoOwners(user.saccoId);
    if (!owners.some((owner) => owner.id === id)) {
      return NextResponse.json({ error: 'Tractor owner not found.' }, { status: 404 });
    }

    return NextResponse.json({ tractors: await farmApi.listOwnerTractors(id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load owner tractors' },
      { status: getErrorStatus(error) },
    );
  }
}
