export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => null)) as
    | { error?: string; details?: unknown }
    | T
    | null;
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && payload.error
        ? payload.error
        : `Request failed (${response.status}).`;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swag-api-error', { detail: message }));
    }
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export const authService = {
  me: () => apiRequest<{ id: string; email: string; name: string; phone?: string; role: 'customer' | 'admin' }>('/auth/me'),
  login: (email: string, password: string) =>
    apiRequest<{ id: string; email: string; name: string; phone?: string; role: 'customer' | 'admin' }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, phone: string, password: string) =>
    apiRequest<{ id: string; email: string; name: string; role: 'customer' }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    }),
  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),
};
