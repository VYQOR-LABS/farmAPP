import { describe, expect, it } from 'vitest';
import { getPaymentOutcome } from './payment-outcome';
import type { PaymentStatusResult } from './types';
import { PAYMENT_STEP_LABELS } from './payment-step-labels';

type Event = PaymentStatusResult & { eventId: string; sequence: number };

function event(partial: Partial<Event> & Pick<Event, 'status' | 'eventId' | 'sequence'>): Event {
  return {
    paymentId: 'payment-1',
    status: partial.status,
    message: partial.message ?? '',
    failureReason: partial.failureReason ?? null,
    failureStage: partial.failureStage ?? null,
    resultCode: null,
    receiptNumber: partial.receiptNumber ?? null,
    expiresAt: null,
    completedAt: null,
    final: ['COMPLETED', 'FAILED', 'CANCELLED', 'TIMEOUT'].includes(partial.status),
    eventId: partial.eventId,
    sequence: partial.sequence,
  };
}

describe('getPaymentOutcome', () => {
  it('uses the shared plain-language voice in all step labels', () => {
    const labels = Object.values(PAYMENT_STEP_LABELS).flatMap((step) => Object.values(step));
    for (const label of labels) {
      expect(label.toLowerCase()).not.toContain(' your ');
      expect(label.toLowerCase()).not.toContain(' you ');
    }
  });
  it('starts with the prompt step active', () => {
    const outcome = getPaymentOutcome([]);
    expect(outcome.steps).toEqual({ prompt: 'active', payment: 'waiting', payout: 'waiting', completion: 'waiting' });
    expect(outcome.dotMode).toBe('progress');
  });

  it('marks a prompt failure and skips later steps', () => {
    const outcome = getPaymentOutcome([event({ status: 'FAILED', eventId: 'failed-prompt', sequence: 1, failureStage: 'prompt', failureReason: 'STK_PUSH_FAILED', message: 'The payment request could not be sent.' })]);
    expect(outcome.steps).toEqual({ prompt: 'failed', payment: 'skipped', payout: 'skipped', completion: 'skipped' });
  });

  it('marks a cancelled prompt as payment failure after prompt success', () => {
    const outcome = getPaymentOutcome([
      event({ status: 'PROMPT_SENT', eventId: 'prompt', sequence: 1 }),
      event({ status: 'CANCELLED', eventId: 'cancel', sequence: 2, failureStage: 'payment', failureReason: 'CUSTOMER_CANCELLED', message: 'The farmer cancelled the M-Pesa prompt.' }),
    ]);
    expect(outcome.steps).toEqual({ prompt: 'done', payment: 'failed', payout: 'skipped', completion: 'skipped' });
  });

  it('marks a timeout with payment failure and no retry that charges later', () => {
    const outcome = getPaymentOutcome([
      event({ status: 'PROMPT_SENT', eventId: 'prompt', sequence: 1 }),
      event({ status: 'TIMEOUT', eventId: 'timeout', sequence: 2, failureStage: 'payment', failureReason: 'PROMPT_TIMEOUT' }),
    ]);
    expect(outcome.steps.payment).toBe('failed');
    expect(outcome.moneyReceived).toBe(false);
  });

  it('marks split failure after payment as payout failure and prevents retry', () => {
    const outcome = getPaymentOutcome([
      event({ status: 'PROMPT_SENT', eventId: 'prompt', sequence: 1 }),
      event({ status: 'PAID', eventId: 'paid', sequence: 2 }),
      event({ status: 'FAILED', eventId: 'failed-split', sequence: 3, failureStage: 'split', failureReason: 'Split amount mismatch', message: 'The payment split failed.' }),
    ]);
    expect(outcome.steps).toEqual({ prompt: 'done', payment: 'done', payout: 'failed', completion: 'skipped' });
    expect(outcome.moneyReceived).toBe(true);
    expect(outcome.retryAllowed).toBe(true);
    expect(outcome.reasonLine).toBe('Failure reason: Split amount mismatch');
  });

  it('marks payout failure after payment as payout failure and prevents retry', () => {
    const outcome = getPaymentOutcome([
      event({ status: 'PAID', eventId: 'paid', sequence: 1 }),
      event({ status: 'PAYOUT_PROCESSING', eventId: 'payout', sequence: 2 }),
      event({ status: 'FAILED', eventId: 'failed-payout', sequence: 3, failureStage: 'payout', failureReason: 'B2C_FAILED' }),
    ]);
    expect(outcome.steps.payout).toBe('failed');
    expect(outcome.moneyReceived).toBe(true);
  });

  it('marks every step done for completion', () => {
    const outcome = getPaymentOutcome([
      event({ status: 'PROMPT_SENT', eventId: 'prompt', sequence: 1 }),
      event({ status: 'PAID', eventId: 'paid', sequence: 2 }),
      event({ status: 'PAYOUT_PROCESSING', eventId: 'payout', sequence: 3 }),
      event({ status: 'COMPLETED', eventId: 'complete', sequence: 4, receiptNumber: 'ABC123' }),
    ]);
    expect(outcome.steps).toEqual({ prompt: 'done', payment: 'done', payout: 'done', completion: 'done' });
    expect(outcome.dotMode).toBe('completed');
  });

  it('uses a generic status line for unknown events', () => {
    const outcome = getPaymentOutcome([event({ status: 'UNKNOWN' as PaymentStatusResult['status'], eventId: 'unknown', sequence: 1, message: '' })]);
    expect(outcome.statusLine).toBe('The payment has an updated status');
  });

  it('ignores duplicate event ids and out-of-order event sequences', () => {
    const paid = event({ status: 'PAID', eventId: 'paid', sequence: 2 });
    const outcome = getPaymentOutcome([
      paid,
      event({ status: 'PROMPT_SENT', eventId: 'prompt', sequence: 1 }),
      paid,
    ]);
    expect(outcome.steps.prompt).toBe('done');
    expect(outcome.steps.payment).toBe('done');
  });
});
