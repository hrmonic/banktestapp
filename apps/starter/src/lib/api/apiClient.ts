import type { ClientConfig } from '../config/clientConfig';
import { logApiError } from '../monitoring/logger';
import { handleApiError, ApiError } from './apiErrors';

export { ApiError } from './apiErrors';

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

export interface ApiClient {
  get<TResponse>(path: string, options?: ApiRequestOptions): Promise<TResponse>;
  getBlob(path: string, options?: ApiRequestOptions): Promise<Blob>;
  post<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions
  ): Promise<TResponse>;
  put<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions
  ): Promise<TResponse>;
  delete<TResponse>(
    path: string,
    options?: ApiRequestOptions
  ): Promise<TResponse>;
}

type ReadResponse<T> = (response: Response) => Promise<T>;

function getEndpoint(base: URL, input: string): URL {
  const relative = input.trim();
  if (/^https?:/i.test(relative))
    throw new Error('Absolute URLs are not allowed in apiClient.');
  if (relative.startsWith('//'))
    throw new Error('Protocol-relative URLs are not allowed in apiClient.');
  if (/^[a-z][a-z\d+.-]*:/i.test(relative))
    throw new Error('Dangerous URL schemes are not allowed in apiClient.');
  const pathname = relative.split('?', 1)[0].replace(/^\//, '');
  for (const segment of pathname.split('/')) {
    const value = decodeURIComponent(segment);
    const hasControl = [...value].some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    });
    if (value === '.' || value === '..' || /[\\/]/.test(value) || hasControl) {
      throw new Error('Chemin API invalide.');
    }
  }
  const endpoint = new URL(relative.replace(/^\//, ''), base);
  if (
    !pathname ||
    endpoint.origin !== base.origin ||
    !endpoint.pathname.startsWith(base.pathname) ||
    endpoint.hash
  ) {
    throw new Error('Chemin API invalide.');
  }
  return endpoint;
}

function waitForRetry(
  delayMs: number,
  signal?: AbortSignal | null
): Promise<void> {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, delayMs);
    function cancel() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function createApiClient(
  config: ClientConfig,
  getAccessToken?: () => string | null
): ApiClient {
  const base = new URL(config.api.baseUrl);
  if (
    base.protocol !== 'https:' ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  ) {
    throw new Error('Point de terminaison API HTTPS requis.');
  }
  base.pathname = base.pathname.replace(/\/+$/, '') + '/';

  async function request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: URL,
    readResponse: ReadResponse<T>,
    options: ApiRequestOptions = {},
    body?: unknown
  ): Promise<T> {
    const {
      timeoutMs = config.api.timeout ?? 10_000,
      signal,
      ...fetchOptions
    } = options;
    const retry = config.api.retry;
    const retries = method === 'GET' ? (retry?.count ?? 0) : 0;
    for (let attempt = 0; ; attempt++) {
      signal?.throwIfAborted();
      const headers = new Headers(fetchOptions.headers);
      headers.delete('Authorization');
      if (config.auth?.mode === 'oidc') {
        const token = getAccessToken?.();
        if (!token) throw new ApiError(401, handleApiError(401).message, false);
        headers.set('Authorization', 'Bearer ' + token);
      }
      const payload = body === undefined ? undefined : JSON.stringify(body);
      if (payload !== undefined)
        headers.set('Content-Type', 'application/json');
      const timeout = AbortSignal.timeout(timeoutMs);
      try {
        const response = await fetch(url.href, {
          ...fetchOptions,
          method,
          headers,
          body: payload,
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
        });
        if (!response.ok) {
          void response.body?.cancel().catch(() => undefined);
          logApiError(response.status);
          const { message, retryable } = handleApiError(response.status);
          throw new ApiError(response.status, message, retryable);
        }
        // Le même délai couvre l'en-tête et la lecture complète du corps.
        return await readResponse(response);
      } catch (error) {
        signal?.throwIfAborted();
        const retryable =
          error instanceof ApiError
            ? error.retryable
            : timeout.aborted || error instanceof TypeError;
        if (!retryable || attempt >= retries) {
          if (timeout.aborted)
            throw new ApiError(408, handleApiError(408).message, false);
          throw error;
        }
        await waitForRetry(retry?.delayMs ?? 1000, signal);
      }
    }
  }

  return {
    get: <T>(path: string, options?: ApiRequestOptions) =>
      request('GET', getEndpoint(base, path), readJson<T>, options),
    getBlob: (path, options) =>
      request(
        'GET',
        getEndpoint(base, path),
        (response) => response.blob(),
        options
      ),
    post: <T>(path: string, body: unknown, options?: ApiRequestOptions) =>
      request('POST', getEndpoint(base, path), readJson<T>, options, body),
    put: <T>(path: string, body: unknown, options?: ApiRequestOptions) =>
      request('PUT', getEndpoint(base, path), readJson<T>, options, body),
    delete: <T>(path: string, options?: ApiRequestOptions) =>
      request('DELETE', getEndpoint(base, path), readJson<T>, options),
  };
}
