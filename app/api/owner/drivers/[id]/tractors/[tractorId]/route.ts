import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function ownerAccess(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  return role === 'OWNER' || role === 'TRACTOR_OWNER';
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string; tractorId: string }> }) {
  if (!ownerAccess(request)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const { id, tractorId } = await params;
    const driver = await farmApi.assignDriver(user.ownerId, id, tractorId);
    return NextResponse.json(driver);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not assign tractor' }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; tractorId: string }> }) {
  if (!ownerAccess(request)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const { id, tractorId } = await params;
    const driver = await farmApi.unassignDriver(user.ownerId, id, tractorId);
    return NextResponse.json(driver);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not remove tractor assignment' }, { status });
  }
}
