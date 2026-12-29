import { NextRequest } from 'next/server';
import { farmApi } from '@/lib/api';
import { acknowledgeWebhookEvent, getPaymentEvents, subscribeToPayment, toPaymentStatusResult, type PaymentWebhookEvent } from '@/lib/payment-events';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const { paymentId } = await context.params;
  if (!paymentId) {
    return new Response(JSON.stringify({ error: 'Payment ID is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!request.cookies.get('payassure-access-token')?.value) {
    return new Response(JSON.stringify({ error: 'Sign in again.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const replayEvents = await farmApi.getPaymentEvents(paymentId);
    for (const event of replayEvents.sort((a, b) => a.sequence - b.sequence)) {
      acknowledgeWebhookEvent(event);
    }
  } catch {
    // The local webhook store may still contain events; the stream stays available.
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | undefined;
  let keepAlive: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (event: PaymentWebhookEvent) => {
        const status = toPaymentStatusResult(event);
        controller.enqueue(encoder.encode(`event: payment\ndata: ${JSON.stringify({ ...status, eventId: event.eventId, sequence: event.sequence, failureStage: event.failureStage })}\n\n`));
        if (status.final) {
          controller.close();
        }
      };

      const replay = getPaymentEvents(paymentId);
      const latest = replay[replay.length - 1];
      if (latest && toPaymentStatusResult(latest).final) {
        for (const event of replay) {
          const status = toPaymentStatusResult(event);
          controller.enqueue(encoder.encode(`event: payment\ndata: ${JSON.stringify({ ...status, eventId: event.eventId, sequence: event.sequence, failureStage: event.failureStage })}\n\n`));
        }
        controller.close();
        return;
      }

      for (const event of replay) sendEvent(event);
      unsubscribe = subscribeToPayment(paymentId, sendEvent);
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': keep-alive\n\n'));
        } catch {
          if (keepAlive) clearInterval(keepAlive);
        }
      }, 15000);
    },
    cancel() {
      unsubscribe?.();
      if (keepAlive) clearInterval(keepAlive);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
