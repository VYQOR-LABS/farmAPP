'use client';

import { useEffect, useRef } from 'react';
import { Check, CircleAlert, RotateCcw, X } from 'lucide-react';
import { formatMoney } from '@/lib/split';
import type { PaymentStatusHook } from '@/hooks/usePaymentStatus';
import { getPaymentOutcome, type StepState } from '@/lib/payment-outcome';
import { PAYMENT_STEP_LABELS } from '@/lib/payment-step-labels';

type Props = {
  open: boolean;
  amount: number;
  phone: string;
  paymentId: string;
  status: PaymentStatusHook;
  onDone: () => void;
  onTryAgain: () => void;
  onCloseFinal: () => void;
  onClose: () => void;
};

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return phone;
  return `${digits.slice(0, 3)} **** ${digits.slice(-3)}`;
}

export default function PaymentStatusModal({ open, amount, phone, paymentId, status, onDone, onTryAgain, onCloseFinal, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!status.final) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [open, status.final]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.preventDefault();
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const blockNavigation = (event: MouseEvent) => {
      if (status.final) return;
      const target = event.target as HTMLElement;
      if (target.closest('a, [data-app-navigation]')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const blockPopState = () => {
      if (!status.final) window.history.pushState(null, '', window.location.href);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', blockNavigation, true);
    window.addEventListener('popstate', blockPopState);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', blockNavigation, true);
      window.removeEventListener('popstate', blockPopState);
      previous?.focus();
    };
  }, [open, status.final]);

  if (!open) return null;

  const outcome = getPaymentOutcome(status.events);
  const final = outcome.final;
  const title = final
    ? outcome.dotMode === 'completed'
      ? 'Payment complete'
      : outcome.dotMode === 'failed'
        ? 'Payment stopped'
        : 'Payment request ended'
    : 'Payment in progress';
  const message = outcome.statusLine;

  const steps: Array<{ key: keyof typeof outcome.steps; label: string; state: StepState }> = [
    { key: 'prompt', label: PAYMENT_STEP_LABELS.prompt[outcome.steps.prompt], state: outcome.steps.prompt },
    { key: 'payment', label: PAYMENT_STEP_LABELS.payment[outcome.steps.payment], state: outcome.steps.payment },
    { key: 'payout', label: PAYMENT_STEP_LABELS.payout[outcome.steps.payout], state: outcome.steps.payout },
    { key: 'completion', label: PAYMENT_STEP_LABELS.completion[outcome.steps.completion], state: outcome.steps.completion },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#431407]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" role="presentation">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-status-title"
        aria-describedby="payment-status-message"
        className="w-full max-w-lg rounded-t-[24px] bg-white shadow-2xl outline-none sm:rounded-[24px]"
      >
        <div className="flex items-start justify-between border-b border-[#E7E5E4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C2410C]">Payment status</p>
            <h2 id="payment-status-title" className="mt-1 text-xl font-semibold">{title}</h2>
          </div>
          {final && (
            <button
              type="button"
              aria-label="Close payment status"
              onClick={onClose}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#57534E] hover:bg-[#F5F5F4]"
            >
              <X size={20}/>
            </button>
          )}
        </div>
        <div className="max-h-[70dvh] overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite" aria-atomic="true">
          <div className="mb-5 text-center">
            {!final ? (
              <span
                data-testid="payment-progress-dot"
                className="payment-progress-dot mx-auto block h-6 w-6 rounded-full bg-[#C2410C]"
              />
            ) : outcome.dotMode === 'completed' ? (
              <span data-testid="payment-final-icon" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#15803D] text-white"><Check size={28}/></span>
            ) : outcome.dotMode === 'failed' ? (
              <span data-testid="payment-final-icon" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#B91C1C] text-white"><X size={28}/></span>
            ) : (
              <span data-testid="payment-final-icon" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F59E0B] text-white"><CircleAlert size={26}/></span>
            )}
            <p id="payment-status-message" className="mt-3 text-sm font-semibold">{message}</p>
            {outcome.reasonLine && <p className="mt-1 text-xs text-[#57534E]">{outcome.reasonLine}</p>}
            {phone && <p className="mt-1 text-sm text-[#57534E]">Phone: {maskPhone(phone)}</p>}
            {status.takingLonger && <p className="mt-2 text-xs text-[#9A3412]">It is taking longer than usual. We are asking for the latest status.</p>}
            {outcome.moneyReceived && (
              <p className="mt-3 rounded-[10px] bg-[#FFF7ED] px-3 py-2 text-xs text-[#431407]">
                Your payment was received. Do not pay again. Contact support with payment reference {paymentId}.
              </p>
            )}
          </div>

          <div className="relative mb-5 grid grid-cols-4" aria-label="Payment progress">
            <span className="absolute left-[12.5%] right-[12.5%] top-[14px] h-px bg-[#D6D3D1]" aria-hidden="true" />
            {steps.map((step) => {
              const finished = step.state === 'done';
              const current = step.state === 'active';
              const failed = step.state === 'failed';
              const skipped = step.state === 'skipped';
              const icon = finished ? <Check size={13}/> : failed ? <X size={13}/> : skipped ? <span aria-hidden="true">-</span> : null;
              const circleClass = finished
                ? 'bg-[#15803D] text-white'
                : failed
                  ? 'bg-[#B91C1C] text-white'
                  : current
                    ? 'bg-[#C2410C] text-white ring-4 ring-[#FED7AA]'
                    : skipped
                      ? 'bg-[#F5F5F4] text-[#A8A29E]'
                      : 'bg-[#E7E5E4] text-[#57534E]';
              return (
                <div key={step.key} className="relative z-[1] min-w-0 text-center">
                  <span className={`mx-auto grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${circleClass}`}>
                    {icon}
                  </span>
                  <span className={`mt-2 block min-h-[45px] px-0.5 text-[11px] leading-[15px] font-medium ${failed ? 'text-[#B91C1C]' : skipped ? 'text-[#A8A29E]' : finished || current ? 'text-[#431407]' : 'text-[#57534E]'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-[12px] bg-[#FFEDD5] px-4 py-3">
            <span className="text-sm text-[#57534E]">Amount</span>
            <b className="text-lg text-[#C2410C]">{formatMoney(amount)}</b>
          </div>
          {outcome.dotMode === 'completed' && outcome.latestEvent?.receiptNumber && (
            <p className="mt-3 text-center text-sm text-[#57534E]">M-Pesa receipt: <b>{outcome.latestEvent.receiptNumber}</b></p>
          )}
        </div>
        {final && (
          <div className="grid grid-cols-2 gap-3 border-t border-[#E7E5E4] px-5 py-4 sm:px-6">
            {outcome.dotMode === 'completed' ? (
              <button type="button" onClick={onDone} className="tap-button col-span-2 bg-[#C2410C] text-white">Done</button>
            ) : !outcome.retryAllowed ? (
              <button type="button" onClick={onCloseFinal} className="tap-button col-span-2 border border-[#D6D3D1] bg-white">Close</button>
            ) : (
              <>
                <button type="button" onClick={onCloseFinal} className="tap-button border border-[#D6D3D1] bg-white">Close</button>
                <button type="button" onClick={onTryAgain} className="tap-button flex items-center justify-center gap-2 bg-[#C2410C] text-white"><RotateCcw size={17}/>Try again</button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
