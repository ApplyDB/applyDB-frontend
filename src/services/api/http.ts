import { API_URL } from '@/lib/config';
import { SESSION_EXPIRED } from '@/lib/authEvents';

interface FieldError {
  field: string;
  message: string;
}
interface Problem {
  detail?: string;
  errors?: FieldError[];
}

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldError[];
  constructor(status: number, message: string, fieldErrors: FieldError[] = []) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const BASE = API_URL ?? '';

// The access token lives in memory only. The refresh token is an HttpOnly cookie.
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

// One refresh at a time. Parallel calls (React StrictMode, several requests
// failing together) share it, because a second call with the same cookie
// would look like token reuse and end the session.
let refreshing: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= fetch(`${BASE}/api/v1/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (res) => {
      if (!res.ok) {
        accessToken = null;
        return null;
      }
      const body = (await res.json()) as { accessToken: string };
      accessToken = body.accessToken;
      return accessToken;
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

interface Options {
  method?: string;
  body?: unknown; // a plain object is sent as JSON, a FormData as multipart
  auth?: boolean; // false for login, register, logout
}

function send(path: string, { method = 'GET', body, auth = true }: Options) {
  const headers: Record<string, string> = {};
  const isForm = body instanceof FormData;
  // For FormData the browser sets the Content-Type itself, including the multipart boundary.
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
}

async function toError(res: Response) {
  const problem = (await res.json().catch(() => null)) as Problem | null;
  const fieldErrors = problem?.errors ?? [];
  const message = fieldErrors.length
    ? fieldErrors.map((e) => e.message).join('. ')
    : (problem?.detail ?? 'Something went wrong');
  return new ApiError(res.status, message, fieldErrors);
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await send(path, options);
    if (res.status === 401 && options.auth !== false) {
      const token = await refreshAccessToken();
      if (token) res = await send(path, options);
      else window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
  } catch {
    throw new ApiError(0, 'Can’t reach the server. Try again.');
  }
  if (!res.ok) throw await toError(res);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}