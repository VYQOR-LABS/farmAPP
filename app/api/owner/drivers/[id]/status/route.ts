import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const role = request.cookies.get('payassure-role')?.value;
  if (role !== 'OWNER' && role !== 'TRACTOR_OWNER') {
    return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  }
  const body = await request.json();
  if (body.status !== 'ACTIVE' && body.status !== 'SUSPENDED') {
    return NextResponse.json({ error: 'Invalid driver status.' }, { status: 400 });
  }
  try {
    const { id } = await params;
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const driver = await farmApi.setDriverStatus(user.ownerId, id, body.status);
    return NextResponse.json(driver);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update driver status' }, { status });
  }
}
