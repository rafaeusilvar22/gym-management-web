export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const API_PREFIX = '/api/v1';
const REFRESH_KEY = 'gm_refresh_token';

// Access token stays in memory only. Refresh token goes to localStorage
// until a BFF exists; see the security note in the README.
let accessToken: string | null = null;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function setTokens(tokens: TokenPair | null) {
  accessToken = tokens?.accessToken ?? null;

  if (tokens) {
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  } else {
    localStorage.removeItem(REFRESH_KEY);
  }
}

export function getStoredRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

// The API rotates the refresh token: parallel calls using the same token
// would be treated as reuse and drop the session. So only one refresh runs
// at a time and the rest wait for the same result.
let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = getStoredRefreshToken();

  if (!refreshToken) {
    return false;
  }

  const response = await fetch(`${API_PREFIX}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
    setTokens(null);
    return false;
  }

  setTokens((await response.json()) as TokenPair);
  return true;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  tenantId?: string;
  auth?: boolean;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};

  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (options.tenantId) headers['X-Tenant-Id'] = options.tenantId;

  return fetch(`${API_PREFIX}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401 && options.auth !== false && (await refreshSession())) {
    response = await send(path, options);
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    const message = Array.isArray(data.message) ? data.message.join('; ') : data.message;
    throw new ApiError(response.status, message ?? 'Erro ao comunicar com a API');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
