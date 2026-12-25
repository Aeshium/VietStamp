import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseStorageClient, getStorageEnvironment } from '../src/storage/storage-client.js';
import { canReadStorageAsset, STORAGE_BUCKET_POLICIES } from '../src/storage/storage-policy.js';
import { createStorageAssetSignedUrl, StorageAccessError, uploadStorageAsset } from '../src/storage/storage-service.js';
import { StorageUploadValidationError, validateStorageUpload } from '../src/storage/upload-validation.js';
import { storageAssets } from '../src/db/schema/index.js';

const pngFile = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8kQAAAAASUVORK5CYII=',
  'base64',
);
const pdfFile = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');

test('Storage buckets are private and apply conservative per-category upload rules', () => {
  assert.deepEqual(Object.keys(STORAGE_BUCKET_POLICIES), [
    'avatars',
    'post-images',
    'destination-images',
    'documents',
    'editorial-images',
  ]);
  assert.ok(Object.values(STORAGE_BUCKET_POLICIES).every((policy) => policy.bucketAccess === 'private'));
  assert.equal(STORAGE_BUCKET_POLICIES.documents.initialVisibility, 'private');
  assert.equal(STORAGE_BUCKET_POLICIES.documents.allowPublic, false);
});

test('storage credentials are required and external endpoints must use HTTPS', () => {
  assert.throws(() => getStorageEnvironment({}), /SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required/);
  assert.throws(() => getStorageEnvironment({
    SUPABASE_URL: 'http://storage.example.com',
    SUPABASE_SERVICE_ROLE_KEY: 'test-key',
  }), /HTTPS project origin/);
  assert.deepEqual(getStorageEnvironment({
    SUPABASE_URL: 'https://project.supabase.co/',
    SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key',
  }), {
    supabaseUrl: 'https://project.supabase.co',
    serviceRoleKey: 'server-only-test-key',
  });
});

test('the backend Supabase client can be created without making a network request', () => {
  const client = createSupabaseStorageClient({
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key',
  });
  assert.equal(typeof client.storage.from, 'function');
});

test('upload validation detects file signatures and rejects MIME spoofing and oversized files', async () => {
  const result = await validateStorageUpload({
    bucket: 'post-images',
    file: pngFile,
    contentType: 'image/png',
  });
  assert.equal(result.contentType, 'image/png');
  assert.equal(result.visibility, 'pending');

  const document = await validateStorageUpload({
    bucket: 'documents',
    file: pdfFile,
    contentType: 'application/pdf',
  });
  assert.equal(document.visibility, 'private');
  await assert.rejects(
    validateStorageUpload({ bucket: 'documents', file: pngFile, contentType: 'image/png' }),
    (error) => error.code === 'UNSUPPORTED_FILE_TYPE',
  );
  await assert.rejects(
    validateStorageUpload({ bucket: 'post-images', file: pngFile, contentType: 'image/jpeg' }),
    (error) => error instanceof StorageUploadValidationError && error.code === 'CONTENT_TYPE_MISMATCH',
  );
  await assert.rejects(
    validateStorageUpload({ bucket: 'unsupported', file: pngFile, contentType: 'image/png' }),
    (error) => error.code === 'UNSUPPORTED_BUCKET',
  );
  await assert.rejects(
    validateStorageUpload({
      bucket: 'avatars',
      file: Buffer.alloc(STORAGE_BUCKET_POLICIES.avatars.maxBytes + 1),
      contentType: 'image/png',
    }),
    (error) => error.code === 'FILE_TOO_LARGE',
  );
});

test('asset access keeps pending/private objects scoped and blocks public documents', () => {
  const asset = { bucket: 'post-images', ownerUserId: 12, visibility: 'pending' };
  assert.equal(canReadStorageAsset(asset, { viewerUserId: 12 }), true);
  assert.equal(canReadStorageAsset(asset, { viewerUserId: 13 }), false);
  assert.equal(canReadStorageAsset(asset, { isModerator: true }), true);
  assert.equal(canReadStorageAsset({ ...asset, visibility: 'public' }), true);
  assert.equal(canReadStorageAsset({ ...asset, bucket: 'documents', visibility: 'public' }), false);
  assert.equal(canReadStorageAsset({ ...asset, bucket: 'documents', visibility: 'private', ownerUserId: 12 }, { isModerator: true }), false);
});

test('uploads use server-generated object paths and persist validated metadata', async () => {
  let uploaded;
  let inserted;
  const storageClient = {
    storage: {
      from(bucket) {
        assert.equal(bucket, 'post-images');
        return {
          async upload(path, file, options) {
            uploaded = { path, file, options };
            return { data: { path }, error: null };
          },
          async remove() {
            return { data: [], error: null };
          },
        };
      },
    },
  };
  const database = {
    insert(table) {
      assert.equal(table, storageAssets);
      return {
        values(metadata) {
          inserted = metadata;
          return { returning: async () => [metadata] };
        },
      };
    },
  };

  const asset = await uploadStorageAsset({
    storageClient,
    database,
    bucket: 'post-images',
    ownerUserId: 12,
    originalName: '../../traveler.png',
    file: pngFile,
    contentType: 'image/png',
  });

  assert.equal(uploaded.file, pngFile);
  assert.equal(uploaded.options.contentType, 'image/png');
  assert.equal(uploaded.options.upsert, false);
  assert.match(uploaded.path, /^12\/[0-9a-f-]+\.png$/i);
  assert.equal(inserted.originalName, 'traveler.png');
  assert.equal(inserted.objectPath, uploaded.path);
  assert.equal(inserted.visibility, 'pending');
  assert.equal(asset, inserted);
});

test('failed metadata persistence removes the uploaded object and exposes cleanup failures', async () => {
  const databaseError = new Error('metadata insert failed');
  let removedPaths;
  const storageClient = {
    storage: {
      from() {
        return {
          async upload(path) {
            return { data: { path }, error: null };
          },
          async remove(paths) {
            removedPaths = paths;
            return { data: [], error: null };
          },
        };
      },
    },
  };
  const database = {
    insert() {
      return { values: () => ({ returning: async () => { throw databaseError; } }) };
    },
  };
  const upload = () => uploadStorageAsset({
    storageClient,
    database,
    bucket: 'post-images',
    ownerUserId: 12,
    originalName: 'traveler.png',
    file: pngFile,
    contentType: 'image/png',
  });

  await assert.rejects(upload(), (error) => error === databaseError);
  assert.match(removedPaths[0], /^12\/[0-9a-f-]+\.png$/i);

  const cleanupError = new Error('storage cleanup failed');
  storageClient.storage.from = () => ({
    async upload(path) {
      return { data: { path }, error: null };
    },
    async remove() {
      return { data: null, error: cleanupError };
    },
  });
  await assert.rejects(
    upload(),
    (error) => error instanceof AggregateError
      && error.errors.includes(databaseError)
      && error.errors.includes(cleanupError),
  );
});

test('signed URLs require authorization and use bounded expiration', async () => {
  let signedPath;
  let signedExpiry;
  const storageClient = {
    storage: {
      from(bucket) {
        assert.equal(bucket, 'post-images');
        return {
          async createSignedUrl(path, expiresInSeconds) {
            signedPath = path;
            signedExpiry = expiresInSeconds;
            return { data: { signedUrl: 'https://storage.example/signed' }, error: null };
          },
        };
      },
    },
  };
  const asset = {
    bucket: 'post-images',
    objectPath: '12/asset.png',
    ownerUserId: 12,
    visibility: 'pending',
  };

  await assert.rejects(
    createStorageAssetSignedUrl({ storageClient, asset, viewerUserId: 13 }),
    StorageAccessError,
  );
  const signedUrl = await createStorageAssetSignedUrl({ storageClient, asset, viewerUserId: 12 });
  assert.equal(signedUrl, 'https://storage.example/signed');
  assert.equal(signedPath, asset.objectPath);
  assert.equal(signedExpiry, 300);
  await assert.rejects(
    createStorageAssetSignedUrl({ storageClient, asset, viewerUserId: 12, expiresInSeconds: 3601 }),
    RangeError,
  );
});
