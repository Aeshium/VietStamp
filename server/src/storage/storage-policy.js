const MiB = 1024 * 1024;
const imageTypes = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);

export const STORAGE_BUCKET_POLICIES = Object.freeze({
  avatars: Object.freeze({
    name: 'avatars',
    bucketAccess: 'private',
    allowedMimeTypes: imageTypes,
    maxBytes: 5 * MiB,
    initialVisibility: 'pending',
    allowPublic: true,
  }),
  'post-images': Object.freeze({
    name: 'post-images',
    bucketAccess: 'private',
    allowedMimeTypes: imageTypes,
    maxBytes: 10 * MiB,
    initialVisibility: 'pending',
    allowPublic: true,
  }),
  'destination-images': Object.freeze({
    name: 'destination-images',
    bucketAccess: 'private',
    allowedMimeTypes: imageTypes,
    maxBytes: 10 * MiB,
    initialVisibility: 'pending',
    allowPublic: true,
  }),
  documents: Object.freeze({
    name: 'documents',
    bucketAccess: 'private',
    allowedMimeTypes: Object.freeze(['application/pdf']),
    maxBytes: 20 * MiB,
    initialVisibility: 'private',
    allowPublic: false,
  }),
  'editorial-images': Object.freeze({
    name: 'editorial-images',
    bucketAccess: 'private',
    allowedMimeTypes: imageTypes,
    maxBytes: 10 * MiB,
    initialVisibility: 'pending',
    allowPublic: true,
  }),
});

export function canReadStorageAsset(asset, { viewerUserId, isModerator = false } = {}) {
  if (!asset || !STORAGE_BUCKET_POLICIES[asset.bucket]) return false;

  if (asset.visibility === 'public') return STORAGE_BUCKET_POLICIES[asset.bucket].allowPublic;
  const isOwner = Number.isSafeInteger(viewerUserId) && viewerUserId > 0 && asset.ownerUserId === viewerUserId;
  if (asset.visibility === 'private') return isOwner;
  if (asset.visibility === 'pending') return isOwner || isModerator === true;
  return false;
}
