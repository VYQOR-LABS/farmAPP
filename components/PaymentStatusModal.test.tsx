import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PaymentStatusModal from './PaymentStatusModal';
import type { PaymentStatusResult } from '@/lib/types';
import type { PaymentStatusHook } from '@/hooks/usePaymentStatus';

type Event = PaymentStatusResult & { eventId: string; sequence: number };

function makeStatus(events: Event[]) {
  const latest = events[events.length - 1] ?? null;
  return {
    stage: latest?.status === 'COMPLETED' ? 'COMPLETED' : latest?.status === 'FAILED' ? 'FAILED' : latest?.status === 'CANCELLED' ? 'CANCELLED' : latest?.status === 'TIMEOUT' ? 'TIMEOUT' : 'INITIATING',
    message: latest?.message ?? 'Sending the payment request...',
    event: latest,
    events,
    final: Boolean(latest?.final),
    takingLonger: false,
  } as PaymentStatusHook;
}

function event(status: PaymentStatusResult['status'], sequence: number, final = false): Event {
  return {
    paymentId: 'payment-1',
    status,
    message: status === 'COMPLETED' ? 'Payout completed successfully.' : 'Waiting.',
    failureReason: null,
    failureStage: null,
    resultCode: null,
    receiptNumber: status === 'COMPLETED' ? 'ABC123' : null,
    expiresAt: null,
    completedAt: final ? '2026-01-01T00:00:00Z' : null,
    final,
    eventId: `${status}-${sequence}`,
    sequence,
  };
}

describe('PaymentStatusModal', () => {
  it('blinks while a payment is in progress', () => {
    const html = renderToStaticMarkup(
      <PaymentStatusModal open amount={3500} phone="254712345678" paymentId="payment-1" status={makeStatus([event('INITIATING', 0)])} onDone={() => undefined} onTryAgain={() => undefined} onCloseFinal={() => undefined} onClose={() => undefined} />,
    );
    expect(html).toContain('data-testid="payment-progress-dot"');
    expect(html).toContain('payment-progress-dot');
    expect(html).not.toContain('Close payment status');
  });

  it('uses static icons and no progress dot for completed and failed finals', () => {
    const completed = renderToStaticMarkup(
      <PaymentStatusModal open amount={3500} phone="254712345678" paymentId="payment-1" status={makeStatus([event('COMPLETED', 4, true)])} onDone={() => undefined} onTryAgain={() => undefined} onCloseFinal={() => undefined} onClose={() => undefined} />,
    );
    expect(completed).toContain('data-testid="payment-final-icon"');
    expect(completed).not.toContain('payment-progress-dot');

    const failed = renderToStaticMarkup(
      <PaymentStatusModal open amount={3500} phone="254712345678" paymentId="payment-1" status={makeStatus([event('FAILED', 3, true)])} onDone={() => undefined} onTryAgain={() => undefined} onCloseFinal={() => undefined} onClose={() => undefined} />,
    );
    expect(failed).toContain('data-testid="payment-final-icon"');
    expect(failed).not.toContain('payment-progress-dot');
  });
});
