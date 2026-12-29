import type { PaymentStatus, PaymentStatusResult } from './types';
import { PAYMENT_STEP_LABELS } from './payment-step-labels';

export type StepState = 'waiting' | 'active' | 'done' | 'failed' | 'skipped';
export type DotMode = 'progress' | 'completed' | 'failed' | 'neutral';

export type PaymentOutcome = {
  steps: {
    prompt: StepState;
    payment: StepState;
    payout: StepState;
    completion: StepState;
  };
  statusLine: string;
  reasonLine: string | null;
  dotMode: DotMode;
  final: boolean;
  moneyReceived: boolean;
  retryAllowed: boolean;
  latestEvent: (PaymentStatusResult & { eventId?: string; sequence?: number }) | null;
};

function isFinalStatus(status: PaymentStatus): boolean {
  return ['COMPLETED', 'SUCCESS', 'FAILED', 'CANCELLED', 'TIMEOUT'].includes(status);
}

function normalizedFailureStage(event: PaymentStatusResult): string {
  return String(event.failureStage || '').trim().toLowerCase();
}

function plainFailureReason(event: (PaymentStatusResult & { eventId?: string; sequence?: number }) | null): string | null {
  if (!event) return null;
  const reason = String(event.failureReason || '').trim();
  if (!reason) return null;
  const normalized = reason.toUpperCase();
  if (normalized.includes('CUSTOMER_CANCELLED') || normalized.includes('CANCEL')) return 'The farmer cancelled the M-Pesa prompt.';
  if (normalized.includes('PROMPT_TIMEOUT') || normalized.includes('TIMEOUT')) return 'The farmer did not respond before the payment expired.';
  return `Failure reason: ${reason}`;
}

export function getPaymentOutcome(
  events: Array<PaymentStatusResult & { eventId?: string; sequence?: number }>,
): PaymentOutcome {
  const ordered = [...events]
    .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
    .filter((event, index, list) => {
      if (event.eventId) return list.findIndex((item) => item.eventId === event.eventId) === index;
      return true;
    });

  const latest = ordered[ordered.length - 1] ?? null;
  const status = latest?.status;
  const hasPrompt = ordered.some((event) => event.status === 'PROMPT_SENT' || event.status === 'PAID' || event.status === 'PAYOUT_PROCESSING' || event.status === 'COMPLETED' || event.status === 'SUCCESS');
  const hasPaid = ordered.some((event) => event.status === 'PAID' || event.status === 'PAYOUT_PROCESSING' || event.status === 'COMPLETED' || event.status === 'SUCCESS');
  const final = Boolean(latest && isFinalStatus(latest.status));

  let steps: PaymentOutcome['steps'] = {
    prompt: 'active',
    payment: 'waiting',
    payout: 'waiting',
    completion: 'waiting',
  };

  if (hasPrompt) {
    steps = { ...steps, prompt: 'done', payment: 'active' };
  }
  if (hasPaid) {
    steps = { ...steps, payment: 'done', payout: 'active' };
  }

  let dotMode: DotMode = 'progress';
  let moneyReceived = false;
  let retryAllowed = true;

  if (status === 'COMPLETED' || status === 'SUCCESS') {
    steps = { prompt: 'done', payment: 'done', payout: 'done', completion: 'done' };
    dotMode = 'completed';
    moneyReceived = true;
    retryAllowed = false;
  } else if (status === 'CANCELLED' || status === 'TIMEOUT') {
    steps = {
      prompt: hasPrompt ? 'done' : 'failed',
      payment: 'failed',
      payout: 'skipped',
      completion: 'skipped',
    };
    dotMode = 'neutral';
    retryAllowed = true;
  } else if (status === 'FAILED') {
    const stage = normalizedFailureStage(latest);
    if (stage === 'prompt') {
      steps = { prompt: 'failed', payment: 'skipped', payout: 'skipped', completion: 'skipped' };
    } else if (stage === 'payment') {
      steps = { prompt: hasPrompt ? 'done' : 'done', payment: 'failed', payout: 'skipped', completion: 'skipped' };
    } else if (stage === 'split' || stage === 'payout' || stage.includes('payout') || stage.includes('split')) {
      steps = { prompt: 'done', payment: 'done', payout: 'failed', completion: 'skipped' };
      moneyReceived = true;
      retryAllowed = true;
    } else if (hasPaid) {
      steps = { prompt: 'done', payment: 'done', payout: 'failed', completion: 'skipped' };
      moneyReceived = true;
      retryAllowed = true;
    } else if (hasPrompt) {
      steps = { prompt: 'done', payment: 'failed', payout: 'skipped', completion: 'skipped' };
    } else {
      steps = { prompt: 'failed', payment: 'skipped', payout: 'skipped', completion: 'skipped' };
    }
    dotMode = 'failed';
  } else if (status === 'PAYOUT_PROCESSING') {
    steps = { prompt: 'done', payment: 'done', payout: 'active', completion: 'waiting' };
  } else if (status === 'PAID') {
    steps = { prompt: 'done', payment: 'done', payout: 'active', completion: 'waiting' };
  } else if (status === 'PROMPT_SENT') {
    steps = { prompt: 'done', payment: 'active', payout: 'waiting', completion: 'waiting' };
  }

  let statusLine: string;
  if (status === 'COMPLETED' || status === 'SUCCESS') {
    statusLine = PAYMENT_STEP_LABELS.completion.done;
  } else if (status === 'FAILED') {
    const stage = normalizedFailureStage(latest as PaymentStatusResult);
    statusLine = stage === 'prompt'
      ? PAYMENT_STEP_LABELS.prompt.failed
      : stage === 'split' || stage === 'payout' || stage.includes('payout') || stage.includes('split')
        ? PAYMENT_STEP_LABELS.payout.failed
        : hasPaid
          ? PAYMENT_STEP_LABELS.payout.failed
          : PAYMENT_STEP_LABELS.payment.failed;
  } else if (status === 'CANCELLED' || status === 'TIMEOUT') {
    statusLine = PAYMENT_STEP_LABELS.payment.failed;
  } else if (status === 'PAYOUT_PROCESSING') {
    statusLine = PAYMENT_STEP_LABELS.payout.active;
  } else if (status === 'PAID') {
    statusLine = PAYMENT_STEP_LABELS.payout.active;
  } else if (status === 'PROMPT_SENT') {
    statusLine = PAYMENT_STEP_LABELS.payment.active;
  } else if (status === 'INITIATING' || status === 'PENDING' || status === 'PROCESSING') {
    statusLine = PAYMENT_STEP_LABELS.prompt.active;
  } else {
    statusLine = 'The payment has an updated status';
  }

  const reasonLine = status === 'FAILED' || status === 'CANCELLED' || status === 'TIMEOUT'
    ? plainFailureReason(latest)
    : null;

  return { steps, statusLine, reasonLine, dotMode, final, moneyReceived, retryAllowed, latestEvent: latest };
}
