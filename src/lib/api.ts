// Centralized API helper with in-memory Bearer auth token & guest cart session ID

let inMemoryAuthToken: string | null = null;
let inMemoryRefreshToken: string | null = null;

export function setAuthTokens(accessToken: string | null, refreshToken?: string | null): void {
  inMemoryAuthToken = accessToken;
  if (refreshToken !== undefined) {
    inMemoryRefreshToken = refreshToken;
  }
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function getRefreshToken(): string | null {
  return inMemoryRefreshToken;
}

const CART_SESSION_KEY = 'kinboni_guest_cart_sid';

export function getCartSessionId(): string {
  try {
    let sid = window.localStorage.getItem(CART_SESSION_KEY);
    if (!sid || !/^[a-zA-Z0-9_-]{8,80}$/.test(sid)) {
      sid = `kb_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      window.localStorage.setItem(CART_SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return 'kb_ephemeral_session';
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (!inMemoryRefreshToken) return false;
  if (activeRefreshPromise) return activeRefreshPromise;

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: inMemoryRefreshToken }),
      });
      if (!res.ok) {
        setAuthTokens(null, null);
        return false;
      }
      const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
      if (data.accessToken) {
        setAuthTokens(data.accessToken, data.refreshToken ?? inMemoryRefreshToken);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  allowTokenRefresh = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Cart-Session', getCartSessionId());
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const isAuthRoute = path.startsWith('/api/auth/') || path.startsWith('/api/admin/auth/');
  if (res.status === 401 && allowTokenRefresh && !isAuthRoute && inMemoryRefreshToken) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      const retryHeaders = new Headers(options.headers);
      retryHeaders.delete('Authorization');
      return apiRequest<T>(path, { ...options, headers: retryHeaders }, false);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as T;
}
