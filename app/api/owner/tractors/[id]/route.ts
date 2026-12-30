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
    const input: Partial<Omit<import('@/lib/types').Tractor,'year'>> & {year?: number | null} = {};
    if (typeof body.registration === 'string') input.registrationPlate = body.registration;
    if (typeof body.registrationPlate === 'string') input.registrationPlate = body.registrationPlate;
    if (typeof body.make === 'string') input.make = body.make;
    if (typeof body.model === 'string') input.model = body.model;
    if (body.year !== undefined) input.year = body.year === null ? null : Number(body.year);
    if (typeof body.nickname === 'string') input.nickname = body.nickname;
    if (typeof body.notes === 'string') input.notes = body.notes;
    const tractor = await farmApi.updateTractor(user.ownerId, id, input);
    return NextResponse.json(tractor);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update tractor' }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!ownerAccess(request)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });
  const { id } = await params;
  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.ownerId) return NextResponse.json({ error: 'Owner account not found' }, { status: 401 });
    const result = await farmApi.deleteTractor(user.ownerId, id);
    return NextResponse.json(result);
  } catch (error) {
    const status = typeof (error as { status?: number }).status === 'number' ? (error as { status: number }).status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not delete tractor' }, { status });
  }
}
