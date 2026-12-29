'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaymentStatus, PaymentStatusResult } from '@/lib/types';

export type PaymentStage = 'INITIATING' | 'PROMPT_SENT' | 'PAID' | 'PAYOUT_PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';

export type PaymentStatusHook = {
  stage: PaymentStage;
  message: string;
  event: PaymentStatusResult | null;
  events: Array<PaymentStatusResult & { eventId?: string; sequence?: number }>;
  final: boolean;
  takingLonger: boolean;
  refreshNow: () => Promise<boolean>;
};

const FINAL_STATUSES: PaymentStatus[] = ['COMPLETED', 'SUCCESS', 'FAILED', 'CANCELLED', 'TIMEOUT'];

export function usePaymentStatus(paymentId: string | null): PaymentStatusHook {
  const [event, setEvent] = useState<PaymentStatusResult | null>(null);
  const [events, setEvents] = useState<Array<PaymentStatusResult & { eventId?: string; sequence?: number }>>([]);
  const [takingLonger, setTakingLonger] = useState(false);
  const sequenceRef = useRef(0);
  const eventIdsRef = useRef(new Set<string>());
  const terminalRef = useRef(false);
  const replayTimerRef = useRef<number | null>(null);

  const applyEvents = useCallback((events: Array<PaymentStatusResult & { eventId?: string; sequence?: number }>) => {
    const filteredEvents = [...events]
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
      .filter((incoming) => {
        if (terminalRef.current) {
          return !incoming.final && !FINAL_STATUSES.includes(incoming.status);
        }
        return true;
      });
    setEvents((current) => {
      const next = [...current];
      for (const incoming of filteredEvents) {
        if (incoming.eventId && next.some((item) => item.eventId === incoming.eventId)) continue;
        const incomingSequence = incoming.sequence ?? 0;
        if (incomingSequence && next.some((item) => (item.sequence ?? 0) === incomingSequence)) continue;
        next.push(incoming);
      }
      return next.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
    });
    const ordered = filteredEvents;
    for (const next of ordered) {
      const sequence = next.sequence ?? 0;
      if (next.eventId && eventIdsRef.current.has(next.eventId)) continue;
      if (sequence && sequence <= sequenceRef.current) continue;
      if (next.eventId) eventIdsRef.current.add(next.eventId);
      if (sequence) sequenceRef.current = sequence;
      if (next.final) {
        terminalRef.current = true;
        setTakingLonger(false);
      }
      setEvent(next);
    }
  }, []);

  const replay = useCallback(async () => {
    if (!paymentId) return false;
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(paymentId)}/replay`, { cache: 'no-store' });
      if (!response.ok) return false;
      const body = await response.json() as { events: Array<PaymentStatusResult & { eventId: string; sequence: number }> };
      applyEvents(body.events);
      return body.events.some((item) => FINAL_STATUSES.includes(item.status));
    } catch {
      return false;
    }
  }, [applyEvents, paymentId]);

  useEffect(() => {
    if (!paymentId) {
      const resetTimer = window.setTimeout(() => {
        setEvent(null);
        setEvents([]);
        setTakingLonger(false);
      }, 0);
      sequenceRef.current = 0;
      eventIdsRef.current.clear();
      terminalRef.current = false;
      return () => window.clearTimeout(resetTimer);
    }

    let stopped = false;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let reconnectAttempt = 0;

    const connect = () => {
      source?.close();
      source = new EventSource(`/api/payments/${encodeURIComponent(paymentId)}/events`);
      source.addEventListener('payment', (raw) => {
        if (stopped) return;
        try {
          const next = JSON.parse((raw as MessageEvent).data) as PaymentStatusResult & { eventId?: string; sequence?: number };
          applyEvents([next]);
          if (next.final) source?.close();
        } catch {
          // Ignore malformed stream payloads.
        }
      });
      source.onerror = () => {
        source?.close();
        if (stopped) return;
        reconnectAttempt += 1;
        reconnectTimer = window.setTimeout(() => void reconnect(), Math.min(1000 * reconnectAttempt, 5000));
      };
    };

    const reconnect = async () => {
      if (stopped) return;
      const final = await replay();
      if (stopped || final) return;
      connect();
    };

    const startTimer = window.setTimeout(() => {
      void replay().then((final) => {
        if (!stopped && !final) connect();
      });
    }, 0);

    return () => {
      stopped = true;
      window.clearTimeout(startTimer);
      source?.close();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, [applyEvents, paymentId, replay]);

  useEffect(() => {
    if (!paymentId || event?.final) {
      if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
      return;
    }
    replayTimerRef.current = window.setTimeout(() => {
      setTakingLonger(true);
      void replay();
    }, 5 * 60 * 1000);
    return () => {
      if (replayTimerRef.current) window.clearTimeout(replayTimerRef.current);
    };
  }, [event?.final, paymentId, replay]);

  const status = event?.status;
  const stage: PaymentStage = status === 'PROMPT_SENT'
    ? 'PROMPT_SENT'
    : status === 'PAID'
      ? 'PAID'
      : status === 'PAYOUT_PROCESSING'
        ? 'PAYOUT_PROCESSING'
        : status === 'COMPLETED' || status === 'SUCCESS'
          ? 'COMPLETED'
          : status === 'FAILED'
            ? 'FAILED'
            : status === 'CANCELLED'
              ? 'CANCELLED'
              : status === 'TIMEOUT'
                ? 'TIMEOUT'
                : 'INITIATING';

  return {
    stage,
    message: event?.message ?? 'Sending the payment request...',
    event,
    events,
    final: Boolean(event?.final),
    takingLonger,
    refreshNow: replay,
  };
}
