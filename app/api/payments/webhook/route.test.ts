import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyPaymentWebhookSignature } from './route';

describe('payment webhook signature', () => {
  it('matches the backend compact JSON body without re-stringifying', () => {
    const rawBody = '{"eventId":"2aa1e9e3-bdf2-4f0d-a0a0-1d6f4ecbe101","eventType":"payment.prompt_sent","paymentId":"cmy8ffu7o0009g14vl3pxibxm","sequence":1,"status":"PROMPT_SENT","message":"Waiting for the farmer to enter their PIN.","timestamp":"2026-12-29T11:12:12.123Z"}';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = `sha256=${crypto.createHmac('sha256', 'test-secret').update(`${timestamp}.${rawBody}`).digest('hex')}`;
    expect(verifyPaymentWebhookSignature(rawBody, timestamp, signature, 'test-secret')).toBe(true);
  });

  it('accepts the raw-body HMAC signature', () => {
    const rawBody = '{"eventId":"test","eventType":"payment.completed"}';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = `sha256=${crypto.createHmac('sha256', 'test-secret').update(`${timestamp}.${rawBody}`).digest('hex')}`;
    expect(verifyPaymentWebhookSignature(rawBody, timestamp, signature, 'test-secret')).toBe(true);
  });

  it('rejects a changed body or timestamp', () => {
    const rawBody = '{"eventId":"test"}';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = `sha256=${crypto.createHmac('sha256', 'test-secret').update(`${timestamp}.${rawBody}`).digest('hex')}`;
    expect(verifyPaymentWebhookSignature(`${rawBody} `, timestamp, signature, 'test-secret')).toBe(false);
  });

  it('rejects expired timestamps', () => {
    const rawBody = '{}';
    const timestamp = String(Math.floor(Date.now() / 1000) - 301);
    const signature = `sha256=${crypto.createHmac('sha256', 'test-secret').update(`${timestamp}.${rawBody}`).digest('hex')}`;
    expect(verifyPaymentWebhookSignature(rawBody, timestamp, signature, 'test-secret')).toBe(false);
  });
});
