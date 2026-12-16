export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

const sessionKey = 'common-meetings-session';
function loadTokens(): TokenPair | null {
  try {
    return JSON.parse(localStorage.getItem(sessionKey) ?? 'null');
  } catch {
    return null;
  }
}

let tokens = loadTokens();
let refreshRequest: Promise<void> | null = null;

export const getTokens = () => tokens;

export function setTokens(value: TokenPair | null) {
  tokens = value;
  if (value) localStorage.setItem(sessionKey, JSON.stringify(value));
  else localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event('sessionchange'));
}

async function request(path: string, options: RequestInit, token?: string) {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`/api${path}`, { ...options, headers });
}

export async function logoutSession() {
  await refreshRequest?.catch(() => undefined);
  const session = tokens;
  if (session) {
    await api<void>('/auth/logout', {
      method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
  }
  setTokens(null);
}

export async function api<T>(path: string, options: RequestInit = {}, authorized = false): Promise<T> {
  const session = authorized ? tokens : null;
  let response = await request(path, options, session?.access_token);

  if (response.status === 401 && session && tokens) {
    if (session === tokens) {
      refreshRequest ??= api<TokenPair>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      }).then((updated) => {
        if (tokens === session) setTokens(updated);
      }).catch((error: unknown) => {
        if (tokens === session) setTokens(null);
        throw error;
      }).finally(() => { refreshRequest = null; });
      await refreshRequest;
    }
    if (tokens) response = await request(path, options, tokens.access_token);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail;
    if (typeof detail === 'string') throw new Error(detail);
    if (Array.isArray(detail)) {
      throw new Error(detail.map((item) => `${item.loc.at(-1)}: ${item.msg}`).join(', '));
    }
    throw new Error(`Ошибка запроса (${response.status})`);
  }

  return response.status === 204 ? undefined as T : response.json();
}
