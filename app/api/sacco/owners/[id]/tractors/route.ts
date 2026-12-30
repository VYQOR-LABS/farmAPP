import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') {
    return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  }

  const user = await farmApi.getCurrentUser();
  if (!user?.saccoId) {
    return NextResponse.json({ tractors: [] });
  }

  const { id } = await params;
  const owners = await farmApi.listSaccoOwners(user.saccoId);
  if (!owners.some((owner) => owner.id === id)) {
    return NextResponse.json({ error: 'Tractor owner not found.' }, { status: 404 });
  }

  return NextResponse.json({ tractors: await farmApi.listOwnerTractors(id) });
}
