export const PAYMENT_STEP_LABELS = {
  prompt: {
    waiting: 'Getting payment request ready',
    active: 'Sending request to the farmer’s phone',
    done: 'Request sent to the farmer’s phone',
    failed: 'Could not send the payment request',
    skipped: 'Not applicable',
  },
  payment: {
    waiting: 'Waiting for request to reach the farmer',
    active: 'Waiting for farmer to enter M-Pesa PIN',
    done: 'Payment confirmed, money received',
    failed: 'Payment failed',
    skipped: 'Payment did not start',
  },
  payout: {
    waiting: 'Payout starts after payment',
    active: 'PayAssure is sending the payout',
    done: 'Payout sent',
    failed: 'Payout failed',
    skipped: 'Payout did not start',
  },
  completion: {
    waiting: 'Final check after payout',
    active: 'Checking that the payout finished',
    done: 'Payment complete',
    failed: 'Payment could not be completed',
    skipped: 'Not completed',
  },
} as const;
