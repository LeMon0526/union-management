import { createFileAsset } from './uploads.repository.js';

const FEEDBACK_IMAGE_MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_FEEDBACK_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeFileName(fileName) {
  const normalized = normalizeText(fileName);

  if (!normalized) {
    return 'feedback-image';
  }

  return normalized.replace(/[\\/]/g, '-');
}

function buildObjectKey({ bizType, userId, fileName }) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 10);

  return `${bizType}/${userId}/${timestamp}-${random}-${sanitizeFileName(fileName)}`;
}

function assertFeedbackImagePayload(payload) {
  const mimeType = normalizeText(payload?.mimeType).toLowerCase();
  const fileSize = Number.parseInt(String(payload?.fileSize ?? ''), 10);
  const dataUrl = normalizeText(payload?.dataUrl);

  if (!ALLOWED_FEEDBACK_IMAGE_TYPES.has(mimeType)) {
    throw createHttpError(400, 'Feedback upload only supports images for now');
  }

  if (Number.isNaN(fileSize) || fileSize <= 0) {
    throw createHttpError(400, 'Upload file size is required');
  }

  if (fileSize > FEEDBACK_IMAGE_MAX_SIZE) {
    throw createHttpError(400, 'Feedback image must be 5MB or smaller');
  }

  if (!dataUrl.startsWith(`data:${mimeType};base64,`)) {
    throw createHttpError(400, 'Upload data URL is invalid');
  }

  return {
    dataUrl,
    fileSize,
    mimeType
  };
}

export function uploadCommonFile(db, userId, payload) {
  const bizType = normalizeText(payload?.bizType);

  if (bizType !== 'feedback_image') {
    throw createHttpError(400, 'Unsupported upload biz type');
  }

  const fileName = sanitizeFileName(payload?.fileName);
  const { dataUrl, fileSize, mimeType } = assertFeedbackImagePayload(payload);
  const asset = createFileAsset(db, {
    objectKey: buildObjectKey({ bizType, userId, fileName }),
    url: dataUrl,
    fileName,
    mimeType,
    fileSize,
    uploadedBy: userId
  });

  return {
    fileId: asset.id,
    objectKey: asset.objectKey,
    url: asset.url,
    fileName: asset.fileName,
    mimeType: asset.mimeType,
    fileSize: asset.fileSize
  };
}

export { FEEDBACK_IMAGE_MAX_SIZE };
