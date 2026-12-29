import type { PaymentStatus, PaymentStatusResult } from './types';

export type PaymentWebhookEvent = {
  eventId: string;
  eventType: string;
  paymentId: string;
  sequence: number;
  status: PaymentStatus;
  message: string;
  receiptNumber?: string | null;
  failureStage?: string;
  failureReason?: string | null;
  timestamp: string;
};

type PaymentEventStore = {
  seenEventIds: Map<string, number>;
  events: Map<string, PaymentWebhookEvent[]>;
  sequences: Map<string, number>;
  pending: Map<string, Map<number, PaymentWebhookEvent>>;
  subscribers: Map<string, Set<(event: PaymentWebhookEvent) => void>>;
};

const storeKey = '__payassurePaymentEventStore';
const globalStore = globalThis as typeof globalThis & { [storeKey]?: PaymentEventStore };

export const paymentEventStore: PaymentEventStore = globalStore[storeKey] ?? {
  seenEventIds: new Map(),
  events: new Map(),
  sequences: new Map(),
  pending: new Map(),
  subscribers: new Map(),
};
globalStore[storeKey] = paymentEventStore;

export function acknowledgeWebhookEvent(event: PaymentWebhookEvent): boolean {
  if (paymentEventStore.seenEventIds.has(event.eventId)) return false;
  paymentEventStore.seenEventIds.set(event.eventId, Date.now());

  const storedEvents = paymentEventStore.events.get(event.paymentId) ?? [];
  const alreadyFinal = storedEvents.some((stored) => isFinalPaymentStatus(stored.status));
  if (alreadyFinal && isFinalPaymentStatus(event.status)) return false;

  const pending = paymentEventStore.pending.get(event.paymentId) ?? new Map<number, PaymentWebhookEvent>();
  pending.set(event.sequence, event);
  paymentEventStore.pending.set(event.paymentId, pending);

  let previousSequence = paymentEventStore.sequences.get(event.paymentId) ?? 0;
  let processed = false;
  let next = event.sequence === 0
    ? pending.get(0)
    : pending.get(previousSequence + 1);
  while (next) {
    if (next.sequence === 0) {
      previousSequence = 0;
    } else {
      previousSequence = next.sequence;
    }
    paymentEventStore.sequences.set(event.paymentId, previousSequence);
    pending.delete(next.sequence);
    if (isFinalPaymentStatus(next.status)) {
      const existingFinal = (paymentEventStore.events.get(event.paymentId) ?? [])
        .some((stored) => isFinalPaymentStatus(stored.status));
      if (existingFinal) {
        next = pending.get(previousSequence + 1);
        continue;
      }
    }
    const events = paymentEventStore.events.get(event.paymentId) ?? [];
    events.push(next);
    events.sort((a, b) => a.sequence - b.sequence);
    paymentEventStore.events.set(event.paymentId, events);
    for (const subscriber of paymentEventStore.subscribers.get(event.paymentId) ?? []) subscriber(next);
    processed = true;
    next = pending.get(previousSequence + 1);
  }
  return processed;
}

export function getPaymentEvents(paymentId: string): PaymentWebhookEvent[] {
  return paymentEventStore.events.get(paymentId) ?? [];
}

export function subscribeToPayment(paymentId: string, subscriber: (event: PaymentWebhookEvent) => void): () => void {
  const subscribers = paymentEventStore.subscribers.get(paymentId) ?? new Set();
  subscribers.add(subscriber);
  paymentEventStore.subscribers.set(paymentId, subscribers);

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0) paymentEventStore.subscribers.delete(paymentId);
  };
}

export function isFinalPaymentStatus(status: PaymentStatus): boolean {
  return status === 'COMPLETED' || status === 'SUCCESS' || status === 'FAILED' || status === 'CANCELLED' || status === 'TIMEOUT';
}

export function toPaymentStatusResult(event: PaymentWebhookEvent): PaymentStatusResult {
  return {
    paymentId: event.paymentId,
    status: event.status,
    message: event.message,
    eventId: event.eventId,
    sequence: event.sequence,
    failureReason: event.failureReason ?? null,
    failureStage: event.failureStage ?? null,
    resultCode: null,
    receiptNumber: event.receiptNumber ?? null,
    expiresAt: null,
    completedAt: isFinalPaymentStatus(event.status) ? event.timestamp : null,
    final: isFinalPaymentStatus(event.status),
  };
}
