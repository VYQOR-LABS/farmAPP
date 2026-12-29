import { NextRequest, NextResponse } from 'next/server';
import { farmApi } from '@/lib/api';
import { acknowledgeWebhookEvent } from '@/lib/payment-events';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const { paymentId } = await context.params;
  if (!request.cookies.get('payassure-access-token')?.value) {
    return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  }

  try {
    const events = await farmApi.getPaymentEvents(paymentId);
    for (const event of events.sort((a, b) => a.sequence - b.sequence)) {
      acknowledgeWebhookEvent(event);
    }
    return NextResponse.json({ paymentId, events });
  } catch (error) {
    const status = error instanceof Error && 'status' in error
      ? (error as Error & { status: number }).status
      : 400;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not replay payment events.' },
      { status: status >= 400 && status < 600 ? status : 400 },
    );
  }
}
