import axios, { isAxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios';

export type ApiResponseMeta = {
  requestId?: string;
  pagination?: {
    nextCursor: string | null;
    hasMore: boolean;
  };
};

export type ApiSuccessEnvelope<T> = {
  data: T;
  meta?: ApiResponseMeta;
};

export type ApiErrorDetail = {
  field?: string;
  message: string;
};

export type ApiErrorPayload = {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId?: string;
};

export type ApiErrorEnvelope = {
  error: ApiErrorPayload;
};

export type LahmApiErrorCode =
  | 'API_NOT_CONFIGURED'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

export class LahmApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly requestId?: string;
  readonly details?: ApiErrorDetail[];

  constructor(params: {
    code: string;
    message: string;
    status?: number;
    requestId?: string;
    details?: ApiErrorDetail[];
  }) {
    super(params.message);
    this.name = 'LahmApiError';
    this.code = params.code;
    this.status = params.status;
    this.requestId = params.requestId;
    this.details = params.details;
  }
}

export function normalizeBaseUrl(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.replace(/\/+$/, '');
}

export function isApiConfigured(rawUrl: string | undefined): boolean {
  return normalizeBaseUrl(rawUrl) !== null;
}

export function createLahmApiClient(config: {
  baseUrl?: string;
  timeoutMs?: number;
  getAccessToken?: () => string | null;
}): AxiosInstance | null {
  const normalizedBaseUrl = normalizeBaseUrl(config.baseUrl);
  if (!normalizedBaseUrl) {
    return null;
  }

  const instance = axios.create({
    baseURL: normalizedBaseUrl,
    timeout: config.timeoutMs ?? 12000,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  instance.interceptors.request.use((request) => {
    const token = config.getAccessToken?.();
    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
  });

  return instance;
}

function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false;
  }
  const errorValue = value.error;
  return (
    typeof errorValue === 'object' &&
    errorValue !== null &&
    'code' in errorValue &&
    typeof errorValue.code === 'string' &&
    'message' in errorValue &&
    typeof errorValue.message === 'string'
  );
}

export function mapToLahmApiError(error: unknown): LahmApiError {
  if (error instanceof LahmApiError) {
    return error;
  }

  if (isAxiosError(error)) {
    const status = error.response?.status;
    const responseData: unknown = error.response?.data;

    if (isApiErrorEnvelope(responseData)) {
      return new LahmApiError({
        code: responseData.error.code,
        message: responseData.error.message,
        status,
        requestId: responseData.error.requestId,
        details: responseData.error.details,
      });
    }

    if (error.code === 'ECONNABORTED') {
      return new LahmApiError({
        code: 'TIMEOUT',
        message: 'The request timed out. Please try again.',
        status,
      });
    }

    if (!error.response) {
      return new LahmApiError({
        code: 'NETWORK_ERROR',
        message: 'Unable to reach Lahm right now. Check your connection and try again.',
      });
    }

    if (status === 401) {
      return new LahmApiError({
        code: 'UNAUTHORIZED',
        message: 'Your session has expired. Please sign in again.',
        status,
      });
    }

    if (status === 403) {
      return new LahmApiError({
        code: 'FORBIDDEN',
        message: 'You do not have permission to view this information.',
        status,
      });
    }

    if (status === 404) {
      return new LahmApiError({
        code: 'NOT_FOUND',
        message: 'The requested information could not be found.',
        status,
      });
    }

    if (status === 409) {
      return new LahmApiError({
        code: 'CONFLICT',
        message: 'This information changed. Please refresh and try again.',
        status,
      });
    }

    return new LahmApiError({
      code: 'SERVER_ERROR',
      message: 'Something went wrong on our side. Please try again.',
      status,
    });
  }

  return new LahmApiError({
    code: 'UNKNOWN_ERROR',
    message: 'Unable to load this information right now.',
  });
}

function isApiSuccessEnvelope<T>(value: unknown): value is ApiSuccessEnvelope<T> {
  return typeof value === 'object' && value !== null && 'data' in value;
}

export async function requestApiData<T>(
  client: AxiosInstance | null,
  config: AxiosRequestConfig,
): Promise<ApiSuccessEnvelope<T>> {
  if (!client) {
    throw new LahmApiError({
      code: 'API_NOT_CONFIGURED',
      message: 'Live backend connection is not configured yet.',
    });
  }

  try {
    const response = await client.request<unknown>(config);
    if (!isApiSuccessEnvelope<T>(response.data)) {
      throw new LahmApiError({
        code: 'INVALID_RESPONSE',
        message: 'Received an unexpected response from the server.',
        status: response.status,
      });
    }
    return response.data;
  } catch (error) {
    throw mapToLahmApiError(error);
  }
}
