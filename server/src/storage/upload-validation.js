import { fileTypeFromBuffer } from 'file-type';
import { STORAGE_BUCKET_POLICIES } from './storage-policy.js';

export class StorageUploadValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'StorageUploadValidationError';
    this.code = code;
  }
}

export async function validateStorageUpload({ bucket, file, contentType }) {
  const policy = STORAGE_BUCKET_POLICIES[bucket];
  if (!policy) throw new StorageUploadValidationError('UNSUPPORTED_BUCKET', 'Bucket lưu trữ không được hỗ trợ.');
  if (!Buffer.isBuffer(file)) throw new StorageUploadValidationError('INVALID_FILE', 'Tệp tải lên không hợp lệ.');
  if (file.length === 0) throw new StorageUploadValidationError('EMPTY_FILE', 'Tệp tải lên đang trống.');
  if (file.length > policy.maxBytes) {
    throw new StorageUploadValidationError('FILE_TOO_LARGE', 'Tệp vượt quá giới hạn dung lượng cho phép.');
  }

  const detectedType = await fileTypeFromBuffer(file);
  if (!detectedType || !policy.allowedMimeTypes.includes(detectedType.mime)) {
    throw new StorageUploadValidationError('UNSUPPORTED_FILE_TYPE', 'Định dạng tệp không được hỗ trợ.');
  }
  if (typeof contentType !== 'string' || contentType.trim().toLowerCase() !== detectedType.mime) {
    throw new StorageUploadValidationError('CONTENT_TYPE_MISMATCH', 'MIME type không khớp với nội dung tệp.');
  }

  return {
    contentType: detectedType.mime,
    extension: detectedType.ext,
    sizeBytes: file.length,
    visibility: policy.initialVisibility,
  };
}
