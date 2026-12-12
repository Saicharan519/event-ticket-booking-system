export const TOKEN_STORAGE_KEY = 'eventpass_token';
export const USER_STORAGE_KEY = 'eventpass_user';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ path?: string; message?: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ path?: string; message?: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorizedHandler: (() => void) | null = null;

export function setOnUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  const token = auth ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (response.status === 401 && auth && onUnauthorizedHandler) {
    onUnauthorizedHandler();
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errPayload = (data as { error?: { code?: string; message?: string; details?: Array<{ path?: string; message?: string }> } })?.error;
    throw new ApiError(
      response.status,
      errPayload?.code ?? 'REQUEST_FAILED',
      errPayload?.message ?? 'Something went wrong. Please try again.',
      errPayload?.details
    );
  }

  return data as T;
}
