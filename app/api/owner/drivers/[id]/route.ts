import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

function ownerAccess(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  return role === 'OWNER' || role === 'TRACTOR_OWNER';
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!ownerAccess(request)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const body = await request.json();
  const { id } = await params;
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const driver = await farmApi.updateDriver(user.ownerId, id, {
      ...(typeof body.name === 'string' ? { name: body.name } : {}),
      ...(typeof body.phone === 'string' ? { phone: body.phone } : {}),
      ...(typeof body.nationalId === 'string' ? { nationalId: body.nationalId } : {}),
      ...(typeof body.licenceNumber === 'string' ? { licenceNumber: body.licenceNumber } : {}),
      ...(typeof body.payoutNumber === 'string' ? { payoutNumber: body.payoutNumber } : {}),
    });
    return NextResponse.json(driver);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update driver' }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!ownerAccess(request)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const { id } = await params;
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const result = await farmApi.deleteDriver(user.ownerId, id);
    return NextResponse.json(result);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not delete driver' }, { status });
  }
}
