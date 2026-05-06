import {
  createActivityMediaRecord,
  createAdminActivity,
  createAdminReward,
  createOperationLog,
  createAdminRewardRedemptionLog,
  createAdminPointsLedgerEntry,
  createFeedbackReviewLog,
  createRewardMediaRecord,
  createRewardInventoryLog,
  createRewardRefundLedgerEntry,
  createRewardShippingRecord,
  deleteActivityMediaForAdmin,
  deleteRewardMediaForAdmin,
  findAdminOperationLogs,
  findActivityGalleryMediaForAdmin,
  findActivityRegistrationsForAdmin,
  findActivitySigninsForAdmin,
  findAdminRewardRedemptionDetail,
  findAdminRewardRedemptions,
  findAdminRewards,
  findActivityFeedbacksForAdmin,
  findActivityRegistrationExportRowsForAdmin,
  findAdminActivities,
  findAdminFeedbackDetail,
  findAdminFeedbackMedia,
  findAdminPointsLedger,
  findActivityByIdForAdmin,
  findActivityPointsRuleByCode,
  findActivityPointsRules,
  findFeedbackGrantRecord,
  findFeedbackReviewLogs,
  findFeedbackReversalRecord,
  findFileAssetsByIds,
  findMemberPointsAccount,
  findPointsRuleByCode,
  findPointsRules,
  findRewardByIdForAdmin,
  findRewardGalleryMediaForAdmin,
  findRewardPointsRefundRecord,
  findRewardPointsSpendRecord,
  findRewardRedemptionLogsForAdmin,
  findRewardShippingForAdmin,
  releaseRewardStockReservation,
  updateAdminActivity,
  updateAdminReward,
  updatePointsRule,
  updateMemberPointsForRefund,
  updateRewardInventoryForShipment,
  updateRewardRedemptionStatus,
  updateFeedbackReviewStatus,
  updateMemberPointsAccountForAdmin,
  upsertActivityPointsRule
} from './admin.repository.js';
import * as XLSX from 'xlsx';

function parsePagination(query) {
  const page = Number.parseInt(query.page ?? '1', 10);
  const pageSize = Number.parseInt(query.pageSize ?? '10', 10);

  const normalizedPage = Number.isNaN(page) || page < 1 ? 1 : page;
  const normalizedPageSize =
    Number.isNaN(pageSize) || pageSize < 1 ? 10 : Math.min(pageSize, 50);

  return {
    page: normalizedPage,
    pageSize: normalizedPageSize,
    offset: (normalizedPage - 1) * normalizedPageSize
  };
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function formatExportTimestamp(date) {
  const pad = (value) => String(value).padStart(2, '0');

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes())
  ].join('');
}

function sanitizeExportFilenamePart(value) {
  return String(value ?? '活动')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 80) || '活动';
}

function formatStatus(value, labels) {
  return labels[value] ?? value ?? '';
}

function buildWorkbookBuffer(sheetName, rows) {
  const worksheet = XLSX.utils.json_to_sheet(rows, { skipHeader: false });
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  return XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'buffer'
  });
}

function writeOperationLog(db, { module, bizId, action, operatorId, detail }) {
  createOperationLog(db, {
    module,
    bizId,
    action,
    operatorId,
    detail: JSON.stringify(detail)
  });
}

function resolveCurrentDate(env) {
  const now = env?.now ? new Date(env.now) : new Date();

  if (Number.isNaN(now.getTime())) {
    throw createHttpError(500, 'Invalid environment time');
  }

  return now;
}

function parseDateTime(value, fieldName) {
  const rawValue = typeof value === 'string' ? value.trim() : '';

  if (!rawValue) {
    throw createHttpError(400, `${fieldName} is required`);
  }

  const normalized = rawValue.replace(' ', 'T');
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    throw createHttpError(400, `${fieldName} is invalid`);
  }

  return {
    raw: rawValue,
    date: parsed
  };
}

function normalizeActivityPayload(payload) {
  const title = payload?.title?.trim();
  const location = payload?.location?.trim();
  const summary = payload?.summary?.trim() ?? null;
  const content = payload?.content?.trim() ?? null;
  const capacity = Number.parseInt(String(payload?.capacity ?? ''), 10);
  const coverFileId = Number.parseInt(String(payload?.coverFileId ?? ''), 10);
  const galleryFileIds = Array.isArray(payload?.galleryFileIds)
    ? payload.galleryFileIds.map((value) => Number.parseInt(String(value), 10))
    : [];
  const feedbackEnabled = payload?.feedbackEnabled === undefined ? true : Boolean(payload.feedbackEnabled);

  if (!title) {
    throw createHttpError(400, 'Title is required');
  }

  if (!location) {
    throw createHttpError(400, 'Location is required');
  }

  if (Number.isNaN(capacity) || capacity < 1) {
    throw createHttpError(400, 'Capacity is invalid');
  }

  if (Number.isNaN(coverFileId) || coverFileId <= 0) {
    throw createHttpError(400, 'Cover file id is invalid');
  }

  if (galleryFileIds.some((fileId) => Number.isNaN(fileId) || fileId <= 0)) {
    throw createHttpError(400, 'Gallery file ids are invalid');
  }

  const startAt = parseDateTime(payload?.startAt, 'Start time');
  const endAt = parseDateTime(payload?.endAt, 'End time');
  const signupStartAt = parseDateTime(payload?.signupStartAt, 'Signup start time');
  const signupEndAt = parseDateTime(payload?.signupEndAt, 'Signup end time');
  const feedbackStartAt = feedbackEnabled
    ? parseDateTime(payload?.feedbackStartAt, 'Feedback start time')
    : { raw: null, date: null };
  const feedbackEndAt = feedbackEnabled
    ? parseDateTime(payload?.feedbackEndAt, 'Feedback end time')
    : { raw: null, date: null };

  if (startAt.date >= endAt.date) {
    throw createHttpError(422, 'Activity start time must be earlier than end time');
  }

  if (signupStartAt.date >= signupEndAt.date) {
    throw createHttpError(422, 'Signup start time must be earlier than end time');
  }

  if (feedbackEnabled && feedbackStartAt.date < endAt.date) {
    throw createHttpError(422, 'Feedback window cannot start before activity ends');
  }

  if (feedbackEnabled && feedbackStartAt.date >= feedbackEndAt.date) {
    throw createHttpError(422, 'Feedback start time must be earlier than end time');
  }

  return {
    title,
    summary,
    content,
    location,
    capacity,
    coverFileId,
    galleryFileIds,
    feedbackEnabled,
    startAt,
    endAt,
    signupStartAt,
    signupEndAt,
    feedbackStartAt,
    feedbackEndAt
  };
}

function deriveActivityStatuses({ publishNow, now, startAt, endAt, signupStartAt, signupEndAt }) {
  if (!publishNow) {
    return {
      status: 'draft',
      signupStatus: 'not_started'
    };
  }

  let status = 'published';

  if (now >= endAt.date) {
    status = 'finished';
  } else if (now >= startAt.date) {
    status = 'ongoing';
  }

  let signupStatus = 'not_started';

  if (now > signupEndAt.date) {
    signupStatus = 'closed';
  } else if (now >= signupStartAt.date) {
    signupStatus = 'open';
  }

  return {
    status,
    signupStatus
  };
}

function resolvePublishNow(payload, existingActivity) {
  if (payload?.publishNow !== undefined) {
    return Boolean(payload.publishNow);
  }

  return existingActivity ? existingActivity.status !== 'draft' : false;
}

function validateActivityMediaFiles(db, coverFileId, galleryFileIds) {
  const allFileIds = [...new Set([coverFileId, ...galleryFileIds])];
  const fileAssets = findFileAssetsByIds(db, allFileIds);

  if (fileAssets.length !== allFileIds.length) {
    throw createHttpError(422, 'One or more activity media files do not exist');
  }

  const fileMap = new Map(fileAssets.map((row) => [row.id, row]));
  const coverFile = fileMap.get(coverFileId);

  if (!coverFile?.mime_type?.startsWith('image/')) {
    throw createHttpError(422, 'Cover file must be an image');
  }

  return galleryFileIds.map((fileId) => {
    const file = fileMap.get(fileId);

    if (file.mime_type.startsWith('image/')) {
      return {
        fileId,
        mediaType: 'image'
      };
    }

    if (file.mime_type.startsWith('video/')) {
      return {
        fileId,
        mediaType: 'video'
      };
    }

    throw createHttpError(422, 'Gallery files must be image or video');
  });
}

function normalizeRewardPayload(payload, { requirePointsCost }) {
  const name = payload?.name?.trim();
  const description = payload?.description?.trim() ?? null;
  const level = payload?.level?.trim() ?? null;
  const stock = Number.parseInt(String(payload?.stock ?? ''), 10);
  const coverFileId = Number.parseInt(String(payload?.coverFileId ?? ''), 10);
  const galleryFileIds = Array.isArray(payload?.galleryFileIds)
    ? payload.galleryFileIds.map((value) => Number.parseInt(String(value), 10))
    : [];
  const sort =
    payload?.sort === undefined ? 0 : Number.parseInt(String(payload.sort), 10);
  const status = payload?.status;
  const pointsCost =
    payload?.pointsCost === undefined
      ? undefined
      : Number.parseInt(String(payload.pointsCost), 10);
  const exchangeStartAt = parseDateTime(payload?.exchangeStartAt, 'Exchange start time');
  const exchangeEndAt = parseDateTime(payload?.exchangeEndAt, 'Exchange end time');

  if (!name) {
    throw createHttpError(400, 'Reward name is required');
  }

  if (Number.isNaN(stock) || stock < 0) {
    throw createHttpError(400, 'Reward stock is invalid');
  }

  if (Number.isNaN(coverFileId) || coverFileId <= 0) {
    throw createHttpError(400, 'Cover file id is invalid');
  }

  if (galleryFileIds.some((fileId) => Number.isNaN(fileId) || fileId <= 0)) {
    throw createHttpError(400, 'Gallery file ids are invalid');
  }

  if (Number.isNaN(sort) || sort < 0) {
    throw createHttpError(400, 'Reward sort is invalid');
  }

  if (!['enabled', 'disabled'].includes(status)) {
    throw createHttpError(400, 'Reward status is invalid');
  }

  if (exchangeStartAt.date >= exchangeEndAt.date) {
    throw createHttpError(422, 'Exchange start time must be earlier than end time');
  }

  if (requirePointsCost && (Number.isNaN(pointsCost) || pointsCost < 1)) {
    throw createHttpError(400, 'Reward points cost is invalid');
  }

  return {
    name,
    description,
    level,
    pointsCost,
    stock,
    coverFileId,
    galleryFileIds,
    sort,
    status,
    exchangeStartAt,
    exchangeEndAt
  };
}

function validateRewardMediaFiles(db, coverFileId, galleryFileIds) {
  const allFileIds = [...new Set([coverFileId, ...galleryFileIds])];
  const fileAssets = findFileAssetsByIds(db, allFileIds);

  if (fileAssets.length !== allFileIds.length) {
    throw createHttpError(422, 'One or more reward media files do not exist');
  }

  const fileMap = new Map(fileAssets.map((row) => [row.id, row]));
  const coverFile = fileMap.get(coverFileId);

  if (!coverFile?.mime_type?.startsWith('image/')) {
    throw createHttpError(422, 'Reward cover file must be an image');
  }

  for (const fileId of galleryFileIds) {
    const file = fileMap.get(fileId);

    if (!file.mime_type.startsWith('image/')) {
      throw createHttpError(422, 'Reward gallery files must be images');
    }
  }
}

function mapAdminActivity(row) {
  return {
    activityId: row.id,
    title: row.title,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    signupStartAt: row.signup_start_at,
    signupEndAt: row.signup_end_at,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    status: row.status,
    signupStatus: row.signup_status,
    feedbackEnabled: row.feedback_enabled === 1,
    createdAt: row.created_at
  };
}

function mapAdminActivityDetail(row, galleryRows) {
  return {
    activityId: row.id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    location: row.location,
    coverFileId: row.cover_file_id,
    galleryFileIds: galleryRows.map((item) => item.file_id),
    startAt: row.start_at,
    endAt: row.end_at,
    signupStartAt: row.signup_start_at,
    signupEndAt: row.signup_end_at,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    status: row.status,
    signupStatus: row.signup_status,
    feedbackEnabled: row.feedback_enabled === 1,
    feedbackStartAt: row.feedback_start_at,
    feedbackEndAt: row.feedback_end_at
  };
}

function mapAdminReward(row) {
  return {
    rewardId: row.id,
    name: row.name,
    description: row.description,
    level: row.level,
    pointsCost: row.points_cost,
    stock: row.stock,
    reservedStock: row.reserved_stock,
    availableStock: row.available_stock,
    coverUrl: row.cover_url,
    exchangeStartAt: row.exchange_start_at,
    exchangeEndAt: row.exchange_end_at,
    status: row.status,
    sort: row.sort
  };
}

function mapAdminRewardDetail(row, galleryRows) {
  return {
    rewardId: row.id,
    name: row.name,
    description: row.description,
    level: row.level,
    pointsCost: row.points_cost,
    stock: row.stock,
    reservedStock: row.reserved_stock,
    availableStock: row.available_stock,
    coverFileId: row.cover_file_id,
    galleryFileIds: galleryRows.map((item) => item.file_id),
    exchangeStartAt: row.exchange_start_at,
    exchangeEndAt: row.exchange_end_at,
    status: row.status,
    sort: row.sort
  };
}

function parseLogDetail(detail) {
  if (!detail) {
    return null;
  }

  try {
    return JSON.parse(detail);
  } catch {
    return null;
  }
}

function mapAdminOperationLog(row) {
  return {
    logId: row.id,
    module: row.module,
    bizId: row.biz_id,
    action: row.action,
    operatorId: row.operator_id,
    operatorName: row.operator_name,
    detail: parseLogDetail(row.detail),
    createdAt: row.created_at
  };
}

function mapFeedbackListItem(row) {
  return {
    feedbackId: row.id,
    userId: row.user_id,
    userName: row.user_name,
    departmentName: row.department_name,
    revisionNo: row.revision_no,
    reviewStatus: row.review_status,
    submittedAt: row.submitted_at,
    rejectReason: row.reject_reason,
    pointsGrantStatus: row.points_grant_amount > 0 ? 'granted' : 'not_granted',
    pointsReversalStatus: row.points_reversal_amount > 0 ? 'reversed' : 'not_reversed'
  };
}

function groupFeedbackMedia(rows) {
  const images = [];
  const videos = [];

  for (const row of rows) {
    if (row.media_type === 'image') {
      images.push({
        fileId: row.file_id,
        url: row.url
      });
      continue;
    }

    if (row.media_type === 'video') {
      videos.push({
        fileId: row.file_id,
        url: row.url,
        duration: row.duration
      });
    }
  }

  return {
    images,
    videos
  };
}

export function listAdminActivities(db, query) {
  const pagination = parsePagination(query);
  const result = findAdminActivities(db, {
    keyword: query.keyword?.trim(),
    status: query.status,
    signupStatus: query.signupStatus,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map(mapAdminActivity),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function listAdminRewards(db, query) {
  const pagination = parsePagination(query);
  const result = findAdminRewards(db, {
    keyword: query.keyword?.trim(),
    status: query.status,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map(mapAdminReward),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function getAdminRewardDetail(db, rewardId) {
  const numericRewardId = Number.parseInt(rewardId, 10);

  if (Number.isNaN(numericRewardId) || numericRewardId <= 0) {
    throw createHttpError(400, 'Invalid reward id');
  }

  const reward = findRewardByIdForAdmin(db, numericRewardId);

  if (!reward) {
    throw createHttpError(404, 'Reward not found');
  }

  const galleryRows = findRewardGalleryMediaForAdmin(db, numericRewardId);

  return mapAdminRewardDetail(reward, galleryRows);
}

export function listAdminOperationLogs(db, query) {
  const pagination = parsePagination(query);
  const normalizedOperatorId =
    query.operatorId === undefined || query.operatorId === ''
      ? undefined
      : Number.parseInt(String(query.operatorId), 10);

  if (normalizedOperatorId !== undefined && (Number.isNaN(normalizedOperatorId) || normalizedOperatorId <= 0)) {
    throw createHttpError(400, 'Invalid operator id');
  }

  if (query.dateFrom && query.dateTo) {
    const dateFrom = parseDateTime(query.dateFrom, 'dateFrom');
    const dateTo = parseDateTime(query.dateTo, 'dateTo');

    if (dateFrom.date > dateTo.date) {
      throw createHttpError(422, 'dateFrom must be earlier than or equal to dateTo');
    }
  }

  const result = findAdminOperationLogs(db, {
    module: query.module?.trim(),
    action: query.action?.trim(),
    operatorId: normalizedOperatorId,
    dateFrom: query.dateFrom?.trim(),
    dateTo: query.dateTo?.trim(),
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map(mapAdminOperationLog),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function createAdminActivityRecord(db, adminUserId, payload, env) {
  const normalized = normalizeActivityPayload(payload);
  const publishNow = resolvePublishNow(payload, null);
  const now = resolveCurrentDate(env);
  const mediaFiles = validateActivityMediaFiles(
    db,
    normalized.coverFileId,
    normalized.galleryFileIds
  );
  const { status, signupStatus } = deriveActivityStatuses({
    publishNow,
    now,
    startAt: normalized.startAt,
    endAt: normalized.endAt,
    signupStartAt: normalized.signupStartAt,
    signupEndAt: normalized.signupEndAt
  });

  const transaction = db.transaction(() => {
    const activityId = createAdminActivity(db, {
      title: normalized.title,
      summary: normalized.summary,
      content: normalized.content,
      location: normalized.location,
      coverFileId: normalized.coverFileId,
      startAt: normalized.startAt.raw,
      endAt: normalized.endAt.raw,
      signupStartAt: normalized.signupStartAt.raw,
      signupEndAt: normalized.signupEndAt.raw,
      capacity: normalized.capacity,
      status,
      signupStatus,
      feedbackEnabled: normalized.feedbackEnabled ? 1 : 0,
      feedbackStartAt: normalized.feedbackEnabled ? normalized.feedbackStartAt.raw : null,
      feedbackEndAt: normalized.feedbackEnabled ? normalized.feedbackEndAt.raw : null,
      adminUserId
    });

    for (const [index, mediaFile] of mediaFiles.entries()) {
      createActivityMediaRecord(db, {
        activityId,
        fileId: mediaFile.fileId,
        mediaType: mediaFile.mediaType,
        purpose: 'gallery',
        sort: index + 1
      });
    }

    writeOperationLog(db, {
      module: 'activity',
      bizId: activityId,
      action: 'create',
      operatorId: adminUserId,
      detail: {
        title: normalized.title,
        status,
        signupStatus,
        capacity: normalized.capacity,
        feedbackEnabled: normalized.feedbackEnabled,
        signupStartAt: normalized.signupStartAt.raw,
        signupEndAt: normalized.signupEndAt.raw
      }
    });

    return {
      activityId,
      title: normalized.title,
      status,
      signupStatus,
      feedbackEnabled: normalized.feedbackEnabled
    };
  });

  return transaction();
}

export function updateAdminActivityRecord(db, adminUserId, activityId, payload, env) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const existingActivity = findActivityByIdForAdmin(db, numericActivityId);

  if (!existingActivity) {
    throw createHttpError(404, 'Activity not found');
  }

  const normalized = normalizeActivityPayload(payload);
  const publishNow = resolvePublishNow(payload, existingActivity);
  const now = resolveCurrentDate(env);
  const mediaFiles = validateActivityMediaFiles(
    db,
    normalized.coverFileId,
    normalized.galleryFileIds
  );

  if (normalized.capacity < existingActivity.registered_count) {
    throw createHttpError(422, 'Capacity cannot be less than current registrations');
  }

  if (
    existingActivity.status === 'finished' &&
    (
      normalized.startAt.raw !== existingActivity.start_at ||
      normalized.endAt.raw !== existingActivity.end_at ||
      normalized.signupStartAt.raw !== existingActivity.signup_start_at ||
      normalized.signupEndAt.raw !== existingActivity.signup_end_at
    )
  ) {
    throw createHttpError(409, 'Finished activity core schedule cannot be changed');
  }

  const { status, signupStatus } = deriveActivityStatuses({
    publishNow,
    now,
    startAt: normalized.startAt,
    endAt: normalized.endAt,
    signupStartAt: normalized.signupStartAt,
    signupEndAt: normalized.signupEndAt
  });

  const transaction = db.transaction(() => {
    updateAdminActivity(db, {
      activityId: numericActivityId,
      title: normalized.title,
      summary: normalized.summary,
      content: normalized.content,
      location: normalized.location,
      coverFileId: normalized.coverFileId,
      startAt: normalized.startAt.raw,
      endAt: normalized.endAt.raw,
      signupStartAt: normalized.signupStartAt.raw,
      signupEndAt: normalized.signupEndAt.raw,
      capacity: normalized.capacity,
      status,
      signupStatus,
      feedbackEnabled: normalized.feedbackEnabled ? 1 : 0,
      feedbackStartAt: normalized.feedbackEnabled ? normalized.feedbackStartAt.raw : null,
      feedbackEndAt: normalized.feedbackEnabled ? normalized.feedbackEndAt.raw : null,
      adminUserId
    });

    deleteActivityMediaForAdmin(db, numericActivityId);

    for (const [index, mediaFile] of mediaFiles.entries()) {
      createActivityMediaRecord(db, {
        activityId: numericActivityId,
        fileId: mediaFile.fileId,
        mediaType: mediaFile.mediaType,
        purpose: 'gallery',
        sort: index + 1
      });
    }

    writeOperationLog(db, {
      module: 'activity',
      bizId: numericActivityId,
      action: 'update',
      operatorId: adminUserId,
      detail: {
        title: normalized.title,
        status,
        signupStatus,
        capacity: normalized.capacity,
        feedbackEnabled: normalized.feedbackEnabled,
        signupStartAt: normalized.signupStartAt.raw,
        signupEndAt: normalized.signupEndAt.raw
      }
    });

    return {
      activityId: numericActivityId,
      title: normalized.title,
      status,
      signupStatus,
      feedbackEnabled: normalized.feedbackEnabled
    };
  });

  return transaction();
}

export function createAdminRewardRecord(db, adminUserId, payload) {
  const normalized = normalizeRewardPayload(payload, {
    requirePointsCost: true
  });

  validateRewardMediaFiles(db, normalized.coverFileId, normalized.galleryFileIds);

  const transaction = db.transaction(() => {
    const rewardId = createAdminReward(db, {
      name: normalized.name,
      description: normalized.description,
      level: normalized.level,
      pointsCost: normalized.pointsCost,
      stock: normalized.stock,
      availableStock: normalized.stock,
      coverFileId: normalized.coverFileId,
      exchangeStartAt: normalized.exchangeStartAt.raw,
      exchangeEndAt: normalized.exchangeEndAt.raw,
      status: normalized.status,
      sort: normalized.sort
    });

    for (const [index, fileId] of normalized.galleryFileIds.entries()) {
      createRewardMediaRecord(db, {
        rewardId,
        fileId,
        sort: index + 1
      });
    }

    writeOperationLog(db, {
      module: 'reward',
      bizId: rewardId,
      action: 'create',
      operatorId: adminUserId,
      detail: {
        name: normalized.name,
        pointsCost: normalized.pointsCost,
        stock: normalized.stock,
        reservedStock: 0,
        availableStock: normalized.stock,
        status: normalized.status
      }
    });

    return {
      rewardId,
      name: normalized.name,
      pointsCost: normalized.pointsCost,
      stock: normalized.stock,
      reservedStock: 0,
      availableStock: normalized.stock,
      status: normalized.status
    };
  });

  return transaction();
}

export function updateAdminRewardRecord(db, adminUserId, rewardId, payload) {
  const numericRewardId = Number.parseInt(rewardId, 10);

  if (Number.isNaN(numericRewardId) || numericRewardId <= 0) {
    throw createHttpError(400, 'Invalid reward id');
  }

  const existingReward = findRewardByIdForAdmin(db, numericRewardId);

  if (!existingReward) {
    throw createHttpError(404, 'Reward not found');
  }

  if (payload?.pointsCost !== undefined) {
    const requestedPointsCost = Number.parseInt(String(payload.pointsCost), 10);

    if (!Number.isNaN(requestedPointsCost) && requestedPointsCost !== existingReward.points_cost) {
      throw createHttpError(409, 'Reward points cost cannot be changed after creation');
    }
  }

  const normalized = normalizeRewardPayload(payload, {
    requirePointsCost: false
  });

  validateRewardMediaFiles(db, normalized.coverFileId, normalized.galleryFileIds);

  if (normalized.stock < existingReward.reserved_stock) {
    throw createHttpError(422, 'Reward stock cannot be less than reserved stock');
  }

  const availableStock = normalized.stock - existingReward.reserved_stock;

  const transaction = db.transaction(() => {
    updateAdminReward(db, {
      rewardId: numericRewardId,
      name: normalized.name,
      description: normalized.description,
      level: normalized.level,
      stock: normalized.stock,
      availableStock,
      coverFileId: normalized.coverFileId,
      exchangeStartAt: normalized.exchangeStartAt.raw,
      exchangeEndAt: normalized.exchangeEndAt.raw,
      status: normalized.status,
      sort: normalized.sort
    });

    deleteRewardMediaForAdmin(db, numericRewardId);

    for (const [index, fileId] of normalized.galleryFileIds.entries()) {
      createRewardMediaRecord(db, {
        rewardId: numericRewardId,
        fileId,
        sort: index + 1
      });
    }

    writeOperationLog(db, {
      module: 'reward',
      bizId: numericRewardId,
      action: 'update',
      operatorId: adminUserId,
      detail: {
        name: normalized.name,
        pointsCost: existingReward.points_cost,
        stock: normalized.stock,
        reservedStock: existingReward.reserved_stock,
        availableStock,
        status: normalized.status
      }
    });

    return {
      rewardId: numericRewardId,
      name: normalized.name,
      pointsCost: existingReward.points_cost,
      stock: normalized.stock,
      reservedStock: existingReward.reserved_stock,
      availableStock,
      status: normalized.status
    };
  });

  return transaction();
}

export function getAdminActivityFeedbacks(db, activityId, query) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const pagination = parsePagination(query);
  const result = findActivityFeedbacksForAdmin(db, {
    activityId: numericActivityId,
    reviewStatus: query.reviewStatus,
    keyword: query.keyword?.trim(),
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map(mapFeedbackListItem),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function getAdminActivityDetail(db, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  const galleryRows = findActivityGalleryMediaForAdmin(db, numericActivityId);

  return mapAdminActivityDetail(activity, galleryRows);
}

export function getAdminActivityRegistrations(db, activityId, query) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  const pagination = parsePagination(query);
  const result = findActivityRegistrationsForAdmin(db, {
    activityId: numericActivityId,
    status: query.status,
    keyword: query.keyword?.trim(),
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    activityId: numericActivityId,
    items: result.rows.map((row) => ({
      registrationId: row.id,
      userId: row.user_id,
      userName: row.user_name,
      mobile: row.mobile,
      identityCard: row.identity_card,
      employeeNo: row.employee_no,
      departmentName: row.department_name,
      registrationStatus: row.status,
      registeredAt: row.registered_at,
      cancelledAt: row.cancelled_at,
      cancelReason: row.cancel_reason,
      signinRecordId: row.signin_record_id,
      signinStatus: row.signin_status ?? 'not_signed_in',
      signinAt: row.signin_at,
      feedbackStatus: row.feedback_status ?? 'not_submitted'
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function exportAdminActivityRegistrations(db, activityId, query, env) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  const rows = findActivityRegistrationExportRowsForAdmin(db, {
    activityId: numericActivityId,
    status: query.status,
    keyword: query.keyword?.trim()
  });
  const exportedRows = rows.map((row, index) => ({
    序号: index + 1,
    姓名: row.user_name ?? '',
    电话: row.mobile ?? '',
    身份证: row.identity_card ?? '',
    工号: row.employee_no ?? '',
    部门: row.department_name ?? '',
    报名状态: formatStatus(row.status, {
      registered: '已报名',
      signed_in: '已签到',
      cancelled: '已取消'
    }),
    签到状态: formatStatus(row.signin_status ?? 'not_signed_in', {
      success: '已签到',
      not_signed_in: '未签到'
    }),
    反馈状态: formatStatus(row.feedback_status ?? 'not_submitted', {
      approved: '已通过',
      pending: '待审核',
      rejected: '已驳回',
      not_submitted: '未提交'
    }),
    报名时间: row.registered_at ?? '',
    签到时间: row.signin_at ?? '',
    取消时间: row.cancelled_at ?? '',
    取消原因: row.cancel_reason ?? ''
  }));
  const now = resolveCurrentDate(env);
  const filename = `${sanitizeExportFilenamePart(activity.title)}-报名名单-${formatExportTimestamp(now)}.xlsx`;
  const buffer = buildWorkbookBuffer('报名名单', exportedRows);

  return {
    filename,
    buffer
  };
}

export function getAdminActivitySignins(db, activityId, query) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  const pagination = parsePagination(query);
  const result = findActivitySigninsForAdmin(db, {
    activityId: numericActivityId,
    status: query.status,
    keyword: query.keyword?.trim(),
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    activityId: numericActivityId,
    items: result.rows.map((row) => ({
      signinRecordId: row.id,
      registrationId: row.registration_id,
      userId: row.user_id,
      userName: row.user_name,
      mobile: row.mobile,
      departmentName: row.department_name,
      signinMethod: row.signin_method,
      signinStatus: row.status,
      signinAt: row.signin_at,
      verifiedBy: row.verified_by,
      feedbackStatus: row.feedback_status ?? 'not_submitted'
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function getAdminFeedbackDetail(db, feedbackId) {
  const numericFeedbackId = Number.parseInt(feedbackId, 10);

  if (Number.isNaN(numericFeedbackId) || numericFeedbackId <= 0) {
    throw createHttpError(400, 'Invalid feedback id');
  }

  const feedback = findAdminFeedbackDetail(db, numericFeedbackId);

  if (!feedback) {
    throw createHttpError(404, 'Activity feedback not found');
  }

  const mediaRows = findAdminFeedbackMedia(db, numericFeedbackId);
  const { images, videos } = groupFeedbackMedia(mediaRows);
  const pointsGrantRecord = findFeedbackGrantRecord(db, {
    userId: feedback.user_id,
    feedbackId: numericFeedbackId
  });
  const pointsReversalRecord = findFeedbackReversalRecord(db, {
    userId: feedback.user_id,
    feedbackId: numericFeedbackId
  });
  const reviewLogs = findFeedbackReviewLogs(db, numericFeedbackId).map((row) => ({
    reviewLogId: row.id,
    actionType: row.action_type,
    reason: row.reason,
    operatorId: row.operator_id,
    operatorName: row.operator_name,
    createdAt: row.created_at
  }));

  return {
    feedbackId: feedback.id,
    activity: {
      activityId: feedback.activity_id,
      title: feedback.activity_title
    },
    member: {
      userId: feedback.user_id,
      name: feedback.user_name,
      departmentName: feedback.department_name
    },
    content: feedback.content,
    reviewStatus: feedback.review_status,
    rejectReason: feedback.reject_reason,
    submittedAt: feedback.submitted_at,
    resubmitFromId: feedback.resubmit_from_id,
    revisionNo: feedback.revision_no,
    images,
    videos,
    pointsGrantRecord: pointsGrantRecord
      ? {
          grantRecordId: pointsGrantRecord.id,
          bizId: pointsGrantRecord.biz_id,
          points: pointsGrantRecord.points,
          createdAt: pointsGrantRecord.created_at
        }
      : null,
    pointsReversalRecord: pointsReversalRecord
      ? {
          ledgerId: pointsReversalRecord.id,
          bizId: pointsReversalRecord.biz_id,
          points: pointsReversalRecord.points,
          createdBy: pointsReversalRecord.created_by,
          createdAt: pointsReversalRecord.created_at
        }
      : null,
    reviewLogs
  };
}

export function approveActivityFeedback(db, adminUserId, feedbackId) {
  const numericFeedbackId = Number.parseInt(feedbackId, 10);
  const feedback = findAdminFeedbackDetail(db, numericFeedbackId);

  if (!feedback) {
    throw createHttpError(404, 'Activity feedback not found');
  }

  if (feedback.review_status !== 'pending') {
    throw createHttpError(409, 'Activity feedback is not pending review');
  }

  const transaction = db.transaction(() => {
    updateFeedbackReviewStatus(db, {
      feedbackId: numericFeedbackId,
      reviewStatus: 'approved',
      rejectReason: null
    });

    createFeedbackReviewLog(db, {
      feedbackId: numericFeedbackId,
      actionType: 'approve',
      reason: null,
      operatorId: adminUserId
    });

    writeOperationLog(db, {
      module: 'feedback',
      bizId: numericFeedbackId,
      action: 'approve',
      operatorId: adminUserId,
      detail: {
        reviewStatus: 'approved'
      }
    });

    return {
      feedbackId: numericFeedbackId,
      reviewStatus: 'approved'
    };
  });

  return transaction();
}

export function rejectActivityFeedback(db, adminUserId, feedbackId, payload) {
  const numericFeedbackId = Number.parseInt(feedbackId, 10);
  const reason = payload?.reason?.trim();
  const feedback = findAdminFeedbackDetail(db, numericFeedbackId);

  if (!feedback) {
    throw createHttpError(404, 'Activity feedback not found');
  }

  if (!reason) {
    throw createHttpError(400, 'Reject reason is required');
  }

  if (feedback.review_status !== 'pending') {
    throw createHttpError(409, 'Activity feedback is not pending review');
  }

  const existingReversal = findFeedbackReversalRecord(db, {
    userId: feedback.user_id,
    feedbackId: numericFeedbackId
  });

  if (existingReversal) {
    throw createHttpError(409, 'Activity feedback points already reversed');
  }

  const grantRecord = findFeedbackGrantRecord(db, {
    userId: feedback.user_id,
    feedbackId: numericFeedbackId
  });
  const pointsToReverse = grantRecord?.points ?? 0;
  const account = findMemberPointsAccount(db, feedback.user_id);

  if (!account) {
    throw createHttpError(404, 'Member points account not found');
  }

  if (account.available_points < pointsToReverse) {
    throw createHttpError(409, 'Insufficient available points for feedback reversal');
  }

  const transaction = db.transaction(() => {
    updateFeedbackReviewStatus(db, {
      feedbackId: numericFeedbackId,
      reviewStatus: 'rejected',
      rejectReason: reason
    });

    if (pointsToReverse > 0) {
      const availablePoints = account.available_points - pointsToReverse;
      const reversedPoints = account.reversed_points + pointsToReverse;

      createAdminPointsLedgerEntry(db, {
        userId: feedback.user_id,
        bizType: 'activity_feedback_reversal',
        bizId: numericFeedbackId,
        pointsDelta: -pointsToReverse,
        balanceAfter: availablePoints,
        remark: '反馈驳回，冲减反馈积分',
        createdBy: adminUserId
      });

      updateMemberPointsAccountForAdmin(db, {
        userId: feedback.user_id,
        availablePoints,
        reversedPoints
      });
    }

    createFeedbackReviewLog(db, {
      feedbackId: numericFeedbackId,
      actionType: 'reject',
      reason,
      operatorId: adminUserId
    });

    writeOperationLog(db, {
      module: 'feedback',
      bizId: numericFeedbackId,
      action: 'reject',
      operatorId: adminUserId,
      detail: {
        reviewStatus: 'rejected',
        reason,
        pointsReversed: pointsToReverse
      }
    });

    return {
      feedbackId: numericFeedbackId,
      reviewStatus: 'rejected',
      pointsReversed: pointsToReverse
    };
  });

  return transaction();
}

export function listAdminRewardRedemptions(db, query) {
  const pagination = parsePagination(query);
  const result = findAdminRewardRedemptions(db, {
    status: query.status,
    keyword: query.keyword?.trim(),
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map((row) => ({
      redemptionId: row.id,
      redeemNo: row.redeem_no,
      userId: row.user_id,
      userName: row.user_name,
      rewardItemId: row.reward_item_id,
      rewardName: row.reward_name,
      pointsCost: row.points_cost,
      quantity: row.quantity,
      status: row.status,
      appliedAt: row.applied_at
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function getAdminRewardRedemptionDetail(db, redemptionId) {
  const numericRedemptionId = Number.parseInt(redemptionId, 10);

  if (Number.isNaN(numericRedemptionId) || numericRedemptionId <= 0) {
    throw createHttpError(400, 'Invalid redemption id');
  }

  const detail = findAdminRewardRedemptionDetail(db, numericRedemptionId);

  if (!detail) {
    throw createHttpError(404, 'Reward redemption not found');
  }

  const statusLogs = findRewardRedemptionLogsForAdmin(db, numericRedemptionId).map((row) => ({
    status: row.status,
    message: row.message,
    operatorId: row.operator_id,
    createdAt: row.created_at
  }));
  const shipping = findRewardShippingForAdmin(db, numericRedemptionId);
  const pointsSpendRecord = findRewardPointsSpendRecord(db, {
    userId: detail.user_id,
    redemptionId: numericRedemptionId
  });
  const pointsRefundRecord = findRewardPointsRefundRecord(db, {
    userId: detail.user_id,
    redemptionId: numericRedemptionId
  });

  return {
    redemptionId: detail.id,
    redeemNo: detail.redeem_no,
    status: detail.status,
    appliedAt: detail.applied_at,
    approvedAt: detail.approved_at,
    shippedAt: detail.shipped_at,
    completedAt: detail.completed_at,
    rejectedAt: detail.rejected_at,
    rejectReason: detail.rejection_reason,
    member: {
      userId: detail.user_id,
      name: detail.user_name,
      departmentName: detail.department_name
    },
    reward: {
      rewardId: detail.reward_item_id,
      name: detail.reward_name,
      description: detail.reward_description,
      coverUrl: detail.cover_url
    },
    receiver: {
      name: detail.receiver_name,
      mobile: detail.receiver_mobile,
      province: detail.receiver_province,
      city: detail.receiver_city,
      district: detail.receiver_district,
      address: detail.receiver_address
    },
    pointsSpendRecord: pointsSpendRecord
      ? {
          ledgerId: pointsSpendRecord.id,
          points: pointsSpendRecord.points,
          balanceAfter: pointsSpendRecord.balance_after,
          createdBy: pointsSpendRecord.created_by,
          createdAt: pointsSpendRecord.created_at
        }
      : null,
    pointsRefundRecord: pointsRefundRecord
      ? {
          ledgerId: pointsRefundRecord.id,
          points: pointsRefundRecord.points,
          balanceAfter: pointsRefundRecord.balance_after,
          createdBy: pointsRefundRecord.created_by,
          createdAt: pointsRefundRecord.created_at
        }
      : null,
    shipping: shipping
      ? {
          company: shipping.company,
          trackingNo: shipping.tracking_no,
          shippedAt: shipping.shipped_at,
          confirmedAt: shipping.confirmed_at,
          status: shipping.status
        }
      : null,
    statusLogs
  };
}

export function approveRewardRedemption(db, adminUserId, redemptionId) {
  const numericRedemptionId = Number.parseInt(redemptionId, 10);
  const detail = findAdminRewardRedemptionDetail(db, numericRedemptionId);

  if (!detail) {
    throw createHttpError(404, 'Reward redemption not found');
  }

  if (detail.status !== 'pending') {
    throw createHttpError(409, 'Reward redemption is not pending approval');
  }

  const approvedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const transaction = db.transaction(() => {
    updateRewardRedemptionStatus(db, {
      redemptionId: numericRedemptionId,
      status: 'approved',
      approvedAt,
      shippedAt: detail.shipped_at,
      rejectedAt: detail.rejected_at,
      rejectionReason: detail.rejection_reason
    });

    createAdminRewardRedemptionLog(db, {
      redemptionId: numericRedemptionId,
      status: 'approved',
      message: '兑换申请审核通过。',
      operatorId: adminUserId
    });

    writeOperationLog(db, {
      module: 'reward_redemption',
      bizId: numericRedemptionId,
      action: 'approve',
      operatorId: adminUserId,
      detail: {
        status: 'approved'
      }
    });

    return {
      redemptionId: numericRedemptionId,
      status: 'approved'
    };
  });

  return transaction();
}

export function shipRewardRedemption(db, adminUserId, redemptionId, payload) {
  const numericRedemptionId = Number.parseInt(redemptionId, 10);
  const detail = findAdminRewardRedemptionDetail(db, numericRedemptionId);
  const company = payload?.company?.trim();
  const trackingNo = payload?.trackingNo?.trim();

  if (!detail) {
    throw createHttpError(404, 'Reward redemption not found');
  }

  if (!company || !trackingNo) {
    throw createHttpError(400, 'Shipping company and tracking number are required');
  }

  if (detail.status !== 'approved') {
    throw createHttpError(409, 'Reward redemption is not ready for shipping');
  }

  const shippedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const transaction = db.transaction(() => {
    updateRewardRedemptionStatus(db, {
      redemptionId: numericRedemptionId,
      status: 'shipped',
      approvedAt: detail.approved_at,
      shippedAt,
      rejectedAt: detail.rejected_at,
      rejectionReason: detail.rejection_reason
    });

    createRewardShippingRecord(db, {
      redemptionId: numericRedemptionId,
      company,
      trackingNo,
      shippedAt
    });

    updateRewardInventoryForShipment(db, {
      rewardItemId: detail.reward_item_id,
      quantity: detail.quantity
    });

    createRewardInventoryLog(db, {
      rewardItemId: detail.reward_item_id,
      changeType: 'deduct',
      quantityDelta: detail.quantity,
      bizType: 'reward_shipping',
      bizId: numericRedemptionId
    });

    createAdminRewardRedemptionLog(db, {
      redemptionId: numericRedemptionId,
      status: 'shipped',
      message: '奖品已发货。',
      operatorId: adminUserId
    });

    writeOperationLog(db, {
      module: 'reward_redemption',
      bizId: numericRedemptionId,
      action: 'ship',
      operatorId: adminUserId,
      detail: {
        status: 'shipped',
        company,
        trackingNo
      }
    });

    return {
      redemptionId: numericRedemptionId,
      status: 'shipped'
    };
  });

  return transaction();
}

export function rejectRewardRedemption(db, adminUserId, redemptionId, payload) {
  const numericRedemptionId = Number.parseInt(redemptionId, 10);
  const detail = findAdminRewardRedemptionDetail(db, numericRedemptionId);
  const reason = payload?.reason?.trim();

  if (!detail) {
    throw createHttpError(404, 'Reward redemption not found');
  }

  if (!reason) {
    throw createHttpError(400, 'Reject reason is required');
  }

  if (!['pending', 'approved'].includes(detail.status)) {
    throw createHttpError(409, 'Reward redemption is not eligible for rejection');
  }

  const existingRefund = findRewardPointsRefundRecord(db, {
    userId: detail.user_id,
    redemptionId: numericRedemptionId
  });

  if (existingRefund) {
    throw createHttpError(409, 'Reward redemption points already refunded');
  }

  const account = findMemberPointsAccount(db, detail.user_id);

  if (!account) {
    throw createHttpError(404, 'Member points account not found');
  }

  const pointsRefunded = detail.points_cost;
  const rejectedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const transaction = db.transaction(() => {
    updateRewardRedemptionStatus(db, {
      redemptionId: numericRedemptionId,
      status: 'rejected',
      approvedAt: detail.approved_at,
      shippedAt: detail.shipped_at,
      rejectedAt,
      rejectionReason: reason
    });

    updateMemberPointsForRefund(db, {
      userId: detail.user_id,
      availablePoints: account.available_points + pointsRefunded,
      spentPoints: Math.max(account.spent_points - pointsRefunded, 0)
    });

    createRewardRefundLedgerEntry(db, {
      userId: detail.user_id,
      redemptionId: numericRedemptionId,
      pointsDelta: pointsRefunded,
      balanceAfter: account.available_points + pointsRefunded,
      remark: `兑换${detail.reward_name}驳回，退回积分`,
      createdBy: adminUserId
    });

    releaseRewardStockReservation(db, {
      rewardItemId: detail.reward_item_id,
      quantity: detail.quantity
    });

    createRewardInventoryLog(db, {
      rewardItemId: detail.reward_item_id,
      changeType: 'release',
      quantityDelta: detail.quantity,
      bizType: 'reward_redemption',
      bizId: numericRedemptionId
    });

    createAdminRewardRedemptionLog(db, {
      redemptionId: numericRedemptionId,
      status: 'rejected',
      message: reason,
      operatorId: adminUserId
    });

    writeOperationLog(db, {
      module: 'reward_redemption',
      bizId: numericRedemptionId,
      action: 'reject',
      operatorId: adminUserId,
      detail: {
        status: 'rejected',
        reason,
        pointsRefunded
      }
    });

    return {
      redemptionId: numericRedemptionId,
      status: 'rejected',
      pointsRefunded
    };
  });

  return transaction();
}

export function getAdminPointsRules(db) {
  return {
    items: findPointsRules(db).map((row) => ({
      ruleCode: row.rule_code,
      ruleName: row.rule_name,
      points: row.points,
      dailyLimit: row.daily_limit,
      status: row.status,
      effectiveFrom: row.effective_from,
      effectiveTo: row.effective_to
    }))
  };
}

export function updateAdminPointsRule(db, adminUserId, ruleCode, payload) {
  const points = Number.parseInt(String(payload?.points ?? ''), 10);
  const dailyLimit =
    payload?.dailyLimit === null || payload?.dailyLimit === undefined
      ? null
      : Number.parseInt(String(payload.dailyLimit), 10);
  const status = payload?.status;
  const rule = findPointsRuleByCode(db, ruleCode);

  if (!rule) {
    throw createHttpError(404, 'Points rule not found');
  }

  if (Number.isNaN(points) || points < 0) {
    throw createHttpError(400, 'Points value is invalid');
  }

  if (dailyLimit !== null && (Number.isNaN(dailyLimit) || dailyLimit < 1)) {
    throw createHttpError(400, 'Daily limit is invalid');
  }

  if (!['enabled', 'disabled'].includes(status)) {
    throw createHttpError(400, 'Points rule status is invalid');
  }

  const transaction = db.transaction(() => {
    updatePointsRule(db, {
      ruleCode,
      points,
      dailyLimit,
      status,
      effectiveFrom: payload?.effectiveFrom ?? null,
      effectiveTo: payload?.effectiveTo ?? null
    });

    writeOperationLog(db, {
      module: 'points_rule',
      bizId: ruleCode,
      action: 'update',
      operatorId: adminUserId,
      detail: {
        ruleCode,
        points,
        dailyLimit,
        status,
        effectiveFrom: payload?.effectiveFrom ?? null,
        effectiveTo: payload?.effectiveTo ?? null
      }
    });

    return {
      ruleCode,
      points,
      dailyLimit,
      status,
      effectiveFrom: payload?.effectiveFrom ?? null,
      effectiveTo: payload?.effectiveTo ?? null
    };
  });

  return transaction();
}

export function getAdminActivityPointsRules(db, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  return {
    activityId: numericActivityId,
    items: findActivityPointsRules(db, numericActivityId).map((row) => ({
      ruleCode: row.rule_code,
      ruleName: row.rule_name,
      defaultPoints: row.default_points,
      overridePoints: row.override_points ?? null,
      status: row.status ?? null
    }))
  };
}

export function updateAdminActivityPointsRule(db, adminUserId, activityId, ruleCode, payload) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const points = Number.parseInt(String(payload?.points ?? ''), 10);
  const status = payload?.status;
  const activity = findActivityByIdForAdmin(db, numericActivityId);
  const baseRule = findPointsRuleByCode(db, ruleCode);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  if (!baseRule) {
    throw createHttpError(404, 'Points rule not found');
  }

  if (Number.isNaN(points) || points < 0) {
    throw createHttpError(400, 'Points value is invalid');
  }

  if (!['enabled', 'disabled'].includes(status)) {
    throw createHttpError(400, 'Points rule status is invalid');
  }

  const transaction = db.transaction(() => {
    upsertActivityPointsRule(db, {
      activityId: numericActivityId,
      ruleCode,
      points,
      status
    });

    const updated = findActivityPointsRuleByCode(db, {
      activityId: numericActivityId,
      ruleCode
    });

    writeOperationLog(db, {
      module: 'activity_points_rule',
      bizId: `${numericActivityId}:${ruleCode}`,
      action: 'update',
      operatorId: adminUserId,
      detail: {
        activityId: numericActivityId,
        ruleCode,
        points,
        status
      }
    });

    return {
      activityId: updated.activity_id,
      ruleCode: updated.rule_code,
      points: updated.points,
      status: updated.status
    };
  });

  return transaction();
}

export function getAdminPointsLedger(db, query) {
  const pagination = parsePagination(query);
  const userId = query.userId ? Number.parseInt(query.userId, 10) : null;
  const activityId = query.activityId ? Number.parseInt(query.activityId, 10) : null;

  const result = findAdminPointsLedger(db, {
    userId: Number.isNaN(userId) ? null : userId,
    bizType: query.bizType,
    activityId: Number.isNaN(activityId) ? null : activityId,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map((row) => ({
      ledgerId: row.id,
      userId: row.user_id,
      userName: row.user_name,
      bizType: row.biz_type,
      bizId: row.biz_id,
      changeType: row.change_type,
      pointsDelta: row.points_delta,
      balanceAfter: row.balance_after,
      remark: row.remark,
      createdBy: row.created_by,
      createdAt: row.created_at,
      activityId: row.activity_id ?? null
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}
