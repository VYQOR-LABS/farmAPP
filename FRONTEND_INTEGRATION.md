# PayAssure Payment Webhooks: Frontend Integration

## Overview

The frontend sends a payment initiation request to the NestJS API. The API returns a payment ID immediately and sends ordered webhook events to the Next.js app as Daraja and payout stages complete. The Next.js app should keep or replay events and forward the current event to the open payment modal. The backend does not require frontend polling.

Stages:

1. `POST /jobs` creates the job/payment and starts the STK push.
2. Daraja accepts the STK push: `payment.prompt_sent`.
3. The STK callback confirms payment: `payment.paid`.
4. All split lines are created and B2C payouts are queued: `payment.payout_processing`.
5. Every payout succeeds: `payment.completed`.

`payment.failed`, `payment.cancelled`, and `payment.timeout` are terminal failure events.

## Backend event body

The backend sends `HTTP POST` to `NEXTJS_PAYMENT_WEBHOOK_URL`.

Required headers:

```text
Content-Type: application/json
x-payassure-signature: sha256=<hex-hmac>
x-payassure-timestamp: <unix-seconds>
x-payassure-event-id: <uuid>
```

The signature is the HMAC-SHA256 of:

```text
<x-payassure-timestamp>.<raw-json-request-body>
```

Use `PAYMENT_WEBHOOK_SECRET` as the HMAC key. Reject timestamps older than five minutes and reject repeated `eventId` values.

JSON fields:

```json
{
  "eventId": "2aa1e9e3-bdf2-4f0d-a9a0-1d6f4ecbe101",
  "eventType": "payment.prompt_sent",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 1,
  "status": "PROMPT_SENT",
  "message": "Waiting for the farmer to enter their PIN.",
  "timestamp": "2026-12-29T11:12:12.123Z"
}
```

Example events:

```json
{
  "eventId": "uuid-paid",
  "eventType": "payment.paid",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 2,
  "status": "PAID",
  "message": "Payment received, waiting for PayAssure to split.",
  "receiptNumber": "SEED-QAA1001",
  "timestamp": "2026-12-29T11:13:02.123Z"
}
```

```json
{
  "eventId": "uuid-payout",
  "eventType": "payment.payout_processing",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 3,
  "status": "PAYOUT_PROCESSING",
  "message": "PayAssure is processing the payout.",
  "timestamp": "2026-12-29T11:13:10.123Z"
}
```

```json
{
  "eventId": "uuid-completed",
  "eventType": "payment.completed",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 4,
  "status": "COMPLETED",
  "message": "Payout finished successfully.",
  "receiptNumber": "SEED-QAA1001",
  "timestamp": "2026-12-29T11:14:02.123Z"
}
```

```json
{
  "eventId": "uuid-failed",
  "eventType": "payment.failed",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 3,
  "status": "FAILED",
  "message": "The payment split failed.",
  "failureStage": "split",
  "failureReason": "Split amount mismatch",
  "timestamp": "2026-12-29T11:13:10.123Z"
}
```

```json
{
  "eventId": "uuid-cancelled",
  "eventType": "payment.cancelled",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 2,
  "status": "CANCELLED",
  "message": "Payment cancelled by the customer.",
  "failureStage": "payment",
  "failureReason": "CUSTOMER_CANCELLED",
  "timestamp": "2026-12-29T11:13:10.123Z"
}
```

```json
{
  "eventId": "uuid-timeout",
  "eventType": "payment.timeout",
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "sequence": 2,
  "status": "TIMEOUT",
  "message": "The payment prompt timed out.",
  "failureStage": "payment",
  "failureReason": "PROMPT_TIMEOUT",
  "timestamp": "2026-12-29T11:18:10.123Z"
}
```

### Next.js TypeScript signature verification

```ts
import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const seenEventIds = new Map<string, number>();

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const timestamp = request.headers.get('x-payassure-timestamp');
  const signature = request.headers.get('x-payassure-signature');
  const eventId = request.headers.get('x-payassure-event-id');

  if (!timestamp || !signature || !eventId) {
    return NextResponse.json({ error: 'Missing signature headers' }, { status: 401 });
  }

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) {
    return NextResponse.json({ error: 'Expired timestamp' }, { status: 401 });
  }

  const secret = process.env.PAYMENT_WEBHOOK_SECRET!;
  const expected = `sha256=${crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex')}`;

  const supplied = Buffer.from(signature);
  const required = Buffer.from(expected);
  if (supplied.length !== required.length ||
      !crypto.timingSafeEqual(supplied, required)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const previous = seenEventIds.get(eventId);
  if (previous) {
    return NextResponse.json({ acknowledged: true, duplicate: true });
  }
  seenEventIds.set(eventId, Date.now());

  const event = JSON.parse(rawBody);
  // Store the event by event.paymentId and publish it to the payment SSE route.

  return NextResponse.json({ acknowledged: true });
}
```

The example should use the exact backend headers `x-payassure-timestamp`; the typo-resistant `x-payassure-timestamp` spelling is required. Do not compare against a re-stringified object.

## Statuses

| Status | Meaning | Final |
|---|---|---|
| `INITIATING` | Payment record was created and STK push is starting | No |
| `PENDING` | Legacy/still-pending payment state | No |
| `PROCESSING` | Payment outcome or split is being reconciled | No |
| `PROMPT_SENT` | Daraja accepted the push | No |
| `PAID` | Daraja confirmed collection | No |
| `PAYOUT_PROCESSING` | Splits exist and payouts are under way | No |
| `COMPLETED` | All payouts successfully completed | Yes |
| `FAILED` | Prompt, payment, split, or payout failed | Yes |
| `CANCELLED` | Customer dismissed the prompt | Yes |
| `TIMEOUT` | Customer did not respond or reconciliation found timeout | Yes |
| `SUCCESS` | Legacy successful payment state | Use `COMPLETED` as the webhook success event |

## Receiving events in Next.js

Create a Next.js route that receives backend webhooks and another route that exposes server-sent events:

```text
POST /api/payments/webhook
GET  /api/payments/:paymentId/events
```

The SSE route should:

- maintain a per-payment subscriber map;
- replay the database/cache events before streaming;
- publish events only after signature verification;
- ignore event sequence numbers already seen;
- close the stream after a final event;
- set `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`.

For multiple Next.js instances, use Redis pub/sub or a shared database as the source of truth. Do not rely on an in-process `Map` for cross-instance delivery. Keep the backend event delivery sequential by sequence number.

## Replay endpoint

Authenticated request:

```http
GET /payments/{paymentId}/events
Authorization: Bearer <accessToken>
```

The backend checks that the payment belongs to the authenticated driver party.

Example response:

```json
{
  "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
  "events": [
    {
      "eventId": "uuid-1",
      "eventType": "payment.prompt_sent",
      "paymentId": "cmy8ffu7o0009g14vl3pxibxm",
      "sequence": 1,
      "status": "PROMPT_SENT",
      "message": "Waiting for the farmer to enter their PIN.",
      "timestamp": "2026-12-29T11:12:12.123Z"
    }
  ]
}
```

After reload or dropped SSE, call replay, sort by `sequence`, skip sequences already displayed, then reconnect to SSE. If replay returns a final event, do not reconnect.

## Initiation and idempotency

Existing endpoint:

```http
POST /jobs
Authorization: Bearer <accessToken>
x-payassure-idempotency-key: <client-generated-key>
```

The key can also be provided as `idempotencyKey` in the existing job JSON body. A double tap should reuse the existing job/payment. The response contains `jobId`, `paymentId`, `total`, and `status`.

## Modal rules

Open the modal as soon as the pay button is pressed. Keep it open and keep the form on the same page until a final event arrives.

| Event/status | Modal | Primary action | Cancel/close |
|---|---|---|---|
| `INITIATING` | Preparing payment | Disabled | Disabled |
| `PROMPT_SENT` | Waiting for PIN | Disabled | Disabled |
| `PAID` | Payment received; splitting | Disabled | Disabled |
| `PAYOUT_PROCESSING` | Processing payout | Disabled | Disabled |
| `COMPLETED` | Show success and receipt number | Done | Enabled |
| `FAILED` | Show failure stage/reason | Retry | Enabled |
| `CANCELLED` | Payment cancelled | Retry | Enabled |
| `TIMEOUT` | Payment timed out | Retry | Enabled |

Do not enable navigation away during non-final states.

## Friendly messages

- `payment.prompt_sent`: Waiting for the farmer to enter their PIN.
- `payment.paid`: Payment received. PayAssure is calculating the payouts.
- `payment.payout_processing`: The split is complete. PayAssure is processing the payouts.
- `payment.completed`: Payout completed successfully.
- `payment.failed`: Show `failureStage` and `failureReason` clearly.
- `payment.cancelled`: The farmer cancelled the M-Pesa prompt.
- `payment.timeout`: The farmer did not respond before the payment expired.

## Edge cases

- Apply events in ascending `sequence`. Ignore a lower/equal sequence already handled.
- Defer events delivered before the modal/SSE connection by replaying or retaining by `paymentId`.
- Call replay after reload or reconnect.
- Double-tap: reuse the same `x-payassure-idempotency-key`; do not create a second payment.
- Closing and returning: call replay and only reconnect for a non-final status.
- Duplicate webhook deliveries use the same `eventId`; make delivery idempotent.
- Webhook endpoint should return HTTP 2xx quickly after validation and enqueue forwarding.

## Environment variables

Backend:

```env
NEXTJS_PAYMENT_WEBHOOK_URL=https://your-nextjs-domain/api/payments/webhook
PAYMENT_WEBHOOK_SECRET=replace-with-a-long-random-secret
MPESA_CALLBACK_URL=https://api.payassure.co.ke
```

Next.js:

```env
PAYMENT_WEBHOOK_SECRET=same-secret-as-the-backend
NEXT_PUBLIC_PAYASSURE_API_URL=https://api.payassure.co.ke
```

Set `CORS_ORIGIN` only for browser API calls. Server-to-server webhook delivery is not controlled by CORS. Use HTTPS in production.

## Known limitations

- The backend stores and retries events in PostgreSQL, but in-memory delivery coordination is per NestJS process. Use a shared queue/worker for strict delivery across many instances.
- Until the final B2C callback arrives, the backend cannot prove recipient wallets received funds.
- A `PAYOUT_PROCESSING` event means split/payout dispatch has started, not that every recipient is paid.
- A replayed event returns stored event data; delivery attempts are not included in the replay response.
- Existing `SUCCESS` payment status is retained for backward compatibility. Frontend payment success should rely on `COMPLETED` or `payment.completed`.
