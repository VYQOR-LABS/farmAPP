import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { acknowledgeWebhookEvent, paymentEventStore, type PaymentWebhookEvent } from '../../../../lib/payment-events';

export function verifyPaymentWebhookSignature(rawBody: string | Uint8Array, timestamp: string, signature: string, secret: string): boolean {
  if (!/^\d{10}$/.test(timestamp)) return false;
  const timestampSeconds = Number(timestamp);
  const age = Math.abs(Date.now() / 1000 - timestampSeconds);
  if (!Number.isFinite(timestampSeconds) || !Number.isFinite(age) || age > 300) return false;

  const rawBytes = typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : Buffer.from(rawBody);
  const signedPayload = Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), rawBytes]);
  const expected = `sha256=${crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex')}`;
  if (!/^sha256=[a-f0-9]{64}$/i.test(signature)) return false;
  const supplied = Buffer.from(signature);
  const required = Buffer.from(expected);
  return supplied.length === required.length && crypto.timingSafeEqual(supplied, required);
}

export async function POST(request: NextRequest) {
  try {
    const rawBodyBytes = new Uint8Array(await request.arrayBuffer());
    const rawBody = Buffer.from(rawBodyBytes).toString('utf8');
    const timestamp = request.headers.get('x-payassure-timestamp');
    const signature = request.headers.get('x-payassure-signature');
    const eventId = request.headers.get('x-payassure-event-id');

    if (!timestamp || !signature || !eventId) {
      return NextResponse.json({ error: 'Missing signature headers' }, { status: 401 });
    }

    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret) {
      const message = 'PAYMENT_WEBHOOK_SECRET is not configured on the Next.js server.';
      console.error('[payment-webhook] 500:', message);
      return NextResponse.json({ error: message }, { status: 500 });
    }
    if (!verifyPaymentWebhookSignature(rawBodyBytes, timestamp, signature, secret)) {
      return NextResponse.json({ error: 'Invalid signature or expired timestamp' }, { status: 401 });
    }

    let event: PaymentWebhookEvent;
    try {
      event = JSON.parse(rawBody) as PaymentWebhookEvent;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not parse the webhook JSON body.';
      console.error('[payment-webhook] Invalid event body:', message);
      return NextResponse.json({ error: `Invalid event body: ${message}` }, { status: 400 });
    }

    if (!event.eventId || event.eventId !== eventId || !event.paymentId || !event.eventType || !Number.isInteger(event.sequence)) {
      return NextResponse.json({ error: 'Invalid event body: eventId, paymentId, eventType, and sequence are required.' }, { status: 400 });
    }

    if (paymentEventStore.seenEventIds.has(eventId)) {
      return NextResponse.json({ acknowledged: true, duplicate: true });
    }
    acknowledgeWebhookEvent(event);
    return NextResponse.json({ acknowledged: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[payment-webhook] 500:', message, error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
