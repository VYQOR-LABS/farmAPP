import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const { paymentId } = await context.params;
  if (!paymentId) return NextResponse.json({ error: 'Payment ID is required.' }, { status: 400 });
  if (!request.cookies.get('payassure-access-token')?.value) {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  }

  try {
    return NextResponse.json(await farmApi.getPaymentStatus(paymentId));
  } catch (error) {
    const status = error instanceof Error && 'status' in error ? (error as Error & { status: number }).status : 400;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not check payment status.' },
      { status: status >= 400 && status < 600 ? status : 400 },
    );
  }
}
