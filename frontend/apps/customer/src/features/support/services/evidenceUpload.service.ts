import { LahmApiError, requestApiData } from '@lahm/api';
import type { EvidenceUploadPurpose } from '../types/reportIssue.types';
import {
  hasSupportAccessToken,
  supportApiClient,
} from './support.service';

export type AuthorizeUploadResponse = {
  uploadUrl: string;
  uploadMethod: string;
  uploadHeaders: Record<string, string>;
  fileAssetId: string;
  uploadToken: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : undefined;
}

function readStringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const headers: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'string') {
      headers[key] = entry;
    }
  }
  return headers;
}

/**
 * Step 1 of API Design §8.2: Authorize short-lived private signed upload.
 */
async function authorizeEvidenceUpload(params: {
  orderId?: string;
  purpose: EvidenceUploadPurpose;
  fileName: string;
  mimeType: string;
  fileSize?: number | null;
}): Promise<AuthorizeUploadResponse> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to upload evidence photos.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: '/api/v1/customer/uploads/authorize',
    data: {
      purpose: params.purpose,
      ...(params.orderId ? { orderId: params.orderId } : {}),
      fileName: params.fileName,
      mimeType: params.mimeType,
      ...(typeof params.fileSize === 'number' && params.fileSize > 0
        ? { fileSize: params.fileSize }
        : {}),
    },
  });

  if (!isRecord(envelope.data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected upload authorization response from the server.',
    });
  }

  const uploadUrl = readString(envelope.data, 'uploadUrl');
  const fileAssetId =
    readString(envelope.data, 'fileAssetId') ??
    readString(envelope.data, 'assetId');

  if (!uploadUrl || !fileAssetId) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Upload URL or asset identifier missing from authorization.',
    });
  }

  return {
    uploadUrl,
    uploadMethod: readString(envelope.data, 'uploadMethod') ?? 'PUT',
    uploadHeaders: readStringRecord(envelope.data.uploadHeaders ?? envelope.data.headers),
    fileAssetId,
    uploadToken: readString(envelope.data, 'uploadToken') ?? null,
  };
}

/**
 * Step 2 of API Design §8.2: Upload binary directly to private signed object storage URL.
 */
async function uploadEvidenceBinary(params: {
  uploadUrl: string;
  uploadMethod: string;
  uploadHeaders: Record<string, string>;
  localUri: string;
  mimeType: string;
}): Promise<void> {
  const localResponse = await fetch(params.localUri);
  if (!localResponse.ok) {
    throw new LahmApiError({
      code: 'UNKNOWN',
      message: 'Could not read the selected photo from your device.',
    });
  }

  const fileBlob = await localResponse.blob();
  const putResponse = await fetch(params.uploadUrl, {
    method: params.uploadMethod,
    headers: {
      'Content-Type': params.mimeType,
      ...params.uploadHeaders,
    },
    body: fileBlob,
  });

  if (!putResponse.ok) {
    throw new LahmApiError({
      code: 'SERVER_ERROR',
      message: 'Photo upload could not be completed. Please try again.',
      status: putResponse.status,
    });
  }
}

/**
 * Step 3 of API Design §8.2: Complete upload & bind private fileAssetId cleanly.
 */
async function completeEvidenceUpload(params: {
  fileAssetId: string;
  uploadToken: string | null;
  orderId?: string;
  purpose: EvidenceUploadPurpose;
}): Promise<{ fileAssetId: string }> {
  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: '/api/v1/customer/uploads/complete',
    data: {
      fileAssetId: params.fileAssetId,
      purpose: params.purpose,
      ...(params.uploadToken ? { uploadToken: params.uploadToken } : {}),
      ...(params.orderId ? { orderId: params.orderId } : {}),
    },
  });

  if (isRecord(envelope.data)) {
    const confirmedId =
      readString(envelope.data, 'fileAssetId') ??
      readString(envelope.data, 'assetId') ??
      params.fileAssetId;
    return { fileAssetId: confirmedId };
  }

  return { fileAssetId: params.fileAssetId };
}

/**
 * Executes the full 3-step API Design §8.2 signed upload flow and returns fileAssetId.
 */
export async function uploadOrderEvidencePhoto(params: {
  orderId?: string;
  purpose: EvidenceUploadPurpose;
  file: {
    uri: string;
    name: string;
    type: string;
    size?: number | null;
  };
}): Promise<{ fileAssetId: string }> {
  const auth = await authorizeEvidenceUpload({
    orderId: params.orderId,
    purpose: params.purpose,
    fileName: params.file.name,
    mimeType: params.file.type,
    fileSize: params.file.size,
  });

  await uploadEvidenceBinary({
    uploadUrl: auth.uploadUrl,
    uploadMethod: auth.uploadMethod,
    uploadHeaders: auth.uploadHeaders,
    localUri: params.file.uri,
    mimeType: params.file.type,
  });

  return completeEvidenceUpload({
    fileAssetId: auth.fileAssetId,
    uploadToken: auth.uploadToken,
    orderId: params.orderId,
    purpose: params.purpose,
  });
}
