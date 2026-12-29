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
let refreshingSession: Promise<boolean> | null = null;
let invalidSession = false;

function showToast(message: string, kind: 'success' | 'error' | 'info' = 'info'): void {
  window.dispatchEvent(new CustomEvent('payassure-toast', { detail: { message, kind } }));
}

export function clearClientSessionStorage(): void {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    for (const key of [...Array(storage.length)].map((_, index) => storage.key(index)).filter((key): key is string => Boolean(key))) {
      if (key.startsWith('payassure')) storage.removeItem(key);
    }
  }
}

export async function logoutAndGoHome(): Promise<void> {
  if (redirectingAfterUnauthorized) return;
  redirectingAfterUnauthorized = true;
  invalidSession = true;

  try {
    await window.fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // The logout cookies should still be cleared by the route when possible.
  } finally {
    clearClientSessionStorage();
    window.location.replace('/login');
  }
}

export async function logoutAndStay(): Promise<void> {
  invalidSession = true;
  clearClientSessionStorage();
  try {
    await window.fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // The logout route clears the HttpOnly cookies when reachable.
  }
  clearClientSessionStorage();
}

export async function logoutToLogin(): Promise<void> {
  clearClientSessionStorage();
  try {
    await window.fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Logout is local-first; network/auth failures must not block navigation.
  } finally {
    clearClientSessionStorage();
    window.location.replace('/login');
  }
}

async function refreshSession(): Promise<boolean> {
  if (refreshingSession) return refreshingSession;

  refreshingSession = (async () => {
    try {
      const response = await window.fetch('/api/auth/refresh', { method: 'POST' });
      if (!response.ok) {
        invalidSession = true;
        return false;
      }
      invalidSession = false;
      showToast('Session refreshed', 'success');
      return true;
    } catch {
      return false;
    } finally {
      refreshingSession = null;
    }
  })();

  return refreshingSession;
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit, isRetry = false): Promise<Response> {
  if (invalidSession) {
    void logoutAndGoHome();
    return new Response(JSON.stringify({
      errorCode: 'INVALID_OR_EXPIRED_ACCESS_TOKEN',
      message: 'Access token is invalid, expired, or revoked.',
    }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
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
    const body = await response.clone().json().catch(() => ({})) as { errorCode?: string };
    const authenticationFailure = body.errorCode === 'AUTH_TOKEN_REQUIRED'
      || body.errorCode === 'INVALID_OR_EXPIRED_ACCESS_TOKEN'
      || !body.errorCode;
    if (!authenticationFailure) return response;
    showToast('Unauthorized. Refreshing your session...', 'error');
    if (isRetry) {
      showToast('Refresh failed. Logging you out.', 'error');
      await logoutAndGoHome();
      return response;
    }
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiFetch(input, init, true);
    }

    showToast('Refresh failed. Logging you out.', 'error');
    await logoutAndGoHome();
  }

  return response;
}
