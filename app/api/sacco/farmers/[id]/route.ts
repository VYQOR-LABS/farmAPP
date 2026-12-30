import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import type { FarmerUpdate } from '@/lib/types';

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
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const values = body as Record<string, unknown>;
  const updates: FarmerUpdate = {};
  if ('name' in values) {
    if (typeof values.name !== 'string' || !values.name.trim()) {
      return NextResponse.json({ error: 'Farmer name is required' }, { status: 400 });
    }
    updates.name = values.name.trim();
  }
  if ('phone' in values) {
    if (typeof values.phone !== 'string' || !values.phone.trim()) {
      return NextResponse.json({ error: 'Farmer phone is required' }, { status: 400 });
    }
    updates.phone = values.phone.trim();
  }
  if ('location' in values) {
    if (values.location !== null && typeof values.location !== 'string') {
      return NextResponse.json({ error: 'Location must be text or null' }, { status: 400 });
    }
    updates.location = typeof values.location === 'string' ? values.location.trim() || null : null;
  }
  if ('nationalId' in values) {
    if (values.nationalId !== null && typeof values.nationalId !== 'string') {
      return NextResponse.json({ error: 'National ID must be text or null' }, { status: 400 });
    }
    updates.nationalId = typeof values.nationalId === 'string' ? values.nationalId.trim() || null : null;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'At least one farmer field must be provided' }, { status: 400 });
  }

  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const { id } = await params;
    await farmApi.updateFarmer(user.saccoId, id, updates);
    return NextResponse.json({ updated: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not update farmer' },
      { status: getErrorStatus(error) },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (request.cookies.get('payassure-role')?.value !== 'SACCO') {
    return NextResponse.json({ error: 'Sacco access required' }, { status: 403 });
  }

  try {
    const user = await farmApi.getCurrentUser();
    if (!user?.saccoId) return NextResponse.json({ error: 'Sacco account not found' }, { status: 401 });
    const { id } = await params;
    const result = await farmApi.deleteFarmer(user.saccoId, id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not delete farmer' },
      { status: getErrorStatus(error) },
    );
  }
}
