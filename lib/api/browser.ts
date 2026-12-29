'use client';

const AUTH_ENDPOINT_PREFIXES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/change-password',
  '/api/auth/logout',
];

let redirectingAfterUnauthorized = false;

async function logoutAndGoHome(): Promise<void> {
  if (redirectingAfterUnauthorized) return;
  redirectingAfterUnauthorized = true;

  try {
    await window.fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // The logout cookies should still be cleared by the route when possible.
  } finally {
    window.localStorage.removeItem('payassure.pending-payment-id');
    window.location.replace('/');
  }
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await window.fetch(input, init);
  const url = typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.pathname
      : input.url;
  const pathname = url.startsWith('http')
    ? new URL(url, window.location.origin).pathname
    : url;

  const isAuthEndpoint = AUTH_ENDPOINT_PREFIXES.some((path) => pathname.startsWith(path));
  if (response.status === 401 && !isAuthEndpoint) {
    void logoutAndGoHome();
  }

  return response;
}
