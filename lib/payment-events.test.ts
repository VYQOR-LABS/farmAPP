import { beforeEach, describe, expect, it } from 'vitest';
import { acknowledgeWebhookEvent, getPaymentEvents, paymentEventStore, isFinalPaymentStatus } from './payment-events';

describe('payment event store', () => {
  beforeEach(() => {
    paymentEventStore.seenEventIds.clear();
    paymentEventStore.events.clear();
    paymentEventStore.sequences.clear();
    paymentEventStore.pending.clear();
    paymentEventStore.subscribers.clear();
  });

  it('orders out-of-order events by sequence', () => {
    acknowledgeWebhookEvent({ eventId: 'paid', eventType: 'payment.paid', paymentId: 'p1', sequence: 2, status: 'PAID', message: 'Paid', timestamp: '2026-01-01T00:00:00Z' });
    expect(getPaymentEvents('p1')).toHaveLength(0);
    acknowledgeWebhookEvent({ eventId: 'prompt', eventType: 'payment.prompt_sent', paymentId: 'p1', sequence: 1, status: 'PROMPT_SENT', message: 'Prompt', timestamp: '2026-01-01T00:00:00Z' });
    expect(getPaymentEvents('p1').map((event) => event.sequence)).toEqual([1, 2]);
  });

  it('ignores duplicate event ids', () => {
    const event = { eventId: 'prompt', eventType: 'payment.prompt_sent', paymentId: 'p2', sequence: 1, status: 'PROMPT_SENT' as const, message: 'Prompt', timestamp: '2026-01-01T00:00:00Z' };
    expect(acknowledgeWebhookEvent(event)).toBe(true);
    expect(acknowledgeWebhookEvent(event)).toBe(false);
    expect(getPaymentEvents('p2')).toHaveLength(1);
  });

  it('recognizes every final webhook status', () => {
    expect(isFinalPaymentStatus('COMPLETED')).toBe(true);
    expect(isFinalPaymentStatus('FAILED')).toBe(true);
    expect(isFinalPaymentStatus('CANCELLED')).toBe(true);
    expect(isFinalPaymentStatus('TIMEOUT')).toBe(true);
    expect(isFinalPaymentStatus('PAYOUT_PROCESSING')).toBe(false);
  });

  it('does not replace a terminal cancellation with a later failed event', () => {
    acknowledgeWebhookEvent({ eventId: 'prompt', eventType: 'payment.prompt_sent', paymentId: 'p3', sequence: 1, status: 'PROMPT_SENT', message: 'Prompt', timestamp: '2026-01-01T00:00:00Z' });
    acknowledgeWebhookEvent({ eventId: 'cancel', eventType: 'payment.cancelled', paymentId: 'p3', sequence: 2, status: 'CANCELLED', failureStage: 'payment', failureReason: 'CUSTOMER_CANCELLED', message: 'Cancelled', timestamp: '2026-01-01T00:00:00Z' });
    expect(acknowledgeWebhookEvent({ eventId: 'failed', eventType: 'payment.failed', paymentId: 'p3', sequence: 3, status: 'FAILED', message: 'Failed', timestamp: '2026-01-01T00:00:01Z' })).toBe(false);
    expect(getPaymentEvents('p3').map((event) => event.status)).toEqual(['PROMPT_SENT', 'CANCELLED']);
  });
});
