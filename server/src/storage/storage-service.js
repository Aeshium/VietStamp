import { randomUUID } from 'node:crypto';
import { storageAssets } from '../db/schema/index.js';
import { canReadStorageAsset, STORAGE_BUCKET_POLICIES } from './storage-policy.js';
import { StorageUploadValidationError, validateStorageUpload } from './upload-validation.js';

export class StorageAccessError extends Error {
  constructor(message = 'Không có quyền truy cập tệp này.') {
    super(message);
    this.name = 'StorageAccessError';
  }
}

function normalizeOriginalName(originalName) {
  if (typeof originalName !== 'string') {
    throw new StorageUploadValidationError('INVALID_FILENAME', 'Tên tệp không hợp lệ.');
  }
  const name = originalName.replace(/\\/g, '/').split('/').pop().replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!name) throw new StorageUploadValidationError('INVALID_FILENAME', 'Tên tệp không hợp lệ.');
  return name.slice(0, 255);
}

export async function uploadStorageAsset({
  storageClient,
  database,
  bucket,
  ownerUserId,
  originalName,
  file,
  contentType,
}) {
  if (!Number.isSafeInteger(ownerUserId) || ownerUserId < 1) {
    throw new StorageUploadValidationError('INVALID_OWNER', 'Tệp phải gắn với người dùng đã xác thực.');
  }
  if (!storageClient?.storage?.from || typeof database?.insert !== 'function') {
    throw new TypeError('A Supabase Storage client and Drizzle database are required.');
  }

  const cleanOriginalName = normalizeOriginalName(originalName);
  const validatedFile = await validateStorageUpload({ bucket, file, contentType });
  const objectPath = `${ownerUserId}/${randomUUID()}.${validatedFile.extension}`;
  const bucketStorage = storageClient.storage.from(bucket);
  const { data, error: uploadError } = await bucketStorage.upload(objectPath, file, {
    contentType: validatedFile.contentType,
    upsert: false,
  });
  if (uploadError) throw uploadError;
  if (data?.path !== objectPath) {
    const pathError = new Error('Supabase Storage did not confirm the uploaded object path.');
    try {
      const { error: cleanupError } = await bucketStorage.remove([objectPath]);
      if (cleanupError) throw cleanupError;
    } catch (cleanupError) {
      throw new AggregateError(
        [pathError, cleanupError],
        'Supabase Storage returned an unexpected object path and cleanup failed.',
      );
    }
    throw pathError;
  }

  const metadata = {
    ownerUserId,
    bucket,
    objectPath,
    originalName: cleanOriginalName,
    contentType: validatedFile.contentType,
    sizeBytes: validatedFile.sizeBytes,
    visibility: validatedFile.visibility,
  };

  try {
    const [asset] = await database.insert(storageAssets).values(metadata).returning();
    if (!asset) throw new Error('The database did not return the stored file metadata.');
    return asset;
  } catch (databaseError) {
    try {
      const { error: cleanupError } = await bucketStorage.remove([objectPath]);
      if (cleanupError) throw cleanupError;
    } catch (cleanupError) {
      throw new AggregateError(
        [databaseError, cleanupError],
        'File metadata could not be saved and the uploaded object could not be cleaned up.',
      );
    }
    throw databaseError;
  }
}

export async function createStorageAssetSignedUrl({
  storageClient,
  asset,
  viewerUserId,
  isModerator = false,
  expiresInSeconds = 300,
}) {
  if (!canReadStorageAsset(asset, { viewerUserId, isModerator })) throw new StorageAccessError();
  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 60 || expiresInSeconds > 3600) {
    throw new RangeError('Signed URL expiration must be between 60 and 3600 seconds.');
  }
  const policy = STORAGE_BUCKET_POLICIES[asset.bucket];
  const { data, error } = await storageClient.storage.from(policy.name).createSignedUrl(asset.objectPath, expiresInSeconds);
  if (error) throw error;
  if (typeof data?.signedUrl !== 'string' || !data.signedUrl) {
    throw new Error('Supabase Storage did not return a signed URL.');
  }
  return data.signedUrl;
}
