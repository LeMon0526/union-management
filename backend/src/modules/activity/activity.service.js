import {
  findMemberActivityDetail,
  findMemberActivities,
  findMyActivities,
  findActivityById,
  findActivityRegistration,
  findActiveActivityRegistration,
  findSigninQr,
  findSigninRecord,
  findLatestActivityFeedback,
  findActivityFeedbackMedia,
  findFileAssetsByIds,
  findFeedbackPointsSummary,
  createActivityRegistration,
  incrementActivityRegisteredCount,
  decrementActivityRegisteredCount,
  findRegisterPointsRule,
  findPointsGrantRecord,
  findSigninPointsRule,
  findFeedbackPointsRule,
  ensureMemberPointsAccount,
  createPointsGrantRecord,
  createPointsLedgerEntry,
  updateMemberPointsAccount,
  createSigninRecord,
  updateRegistrationStatus,
  cancelActivityRegistration,
  reactivateActivityRegistration,
  createActivityFeedback,
  createActivityFeedbackMedia
} from './activity.repository.js';

const feedbackImageMaxCount = 9;
const allowedFeedbackImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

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

function mapMemberActivity(row) {
  return {
    activityId: row.id,
    title: row.title,
    coverUrl: row.cover_url,
    summary: row.summary,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    signupStatus: row.signup_status,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    currentUserRegistrationStatus: row.current_user_registration_status ?? null
  };
}

function deriveFeedbackStatus(row) {
  if (!row.feedback_id) {
    return 'not_submitted';
  }

  return 'submitted';
}

function deriveActionCode(row) {
  if (row.feedback_review_status === 'rejected') {
    return 'resubmit_feedback';
  }

  if (row.feedback_review_status === 'pending') {
    return 'view_feedback';
  }

  if (row.feedback_review_status === 'approved') {
    return 'view_feedback';
  }

  if (row.signin_status === 'signed_in') {
    return 'submit_feedback';
  }

  if (row.registration_status === 'registered') {
    return 'view_registration';
  }

  return 'view_activity';
}

function mapMyActivity(row) {
  return {
    activityId: row.id,
    title: row.title,
    coverUrl: row.cover_url,
    startAt: row.start_at,
    endAt: row.end_at,
    location: row.location,
    registrationStatus: row.registration_status,
    signinStatus: row.signin_status,
    feedbackStatus: deriveFeedbackStatus(row),
    feedbackReviewStatus: row.feedback_review_status ?? null,
    actionCode: deriveActionCode(row)
  };
}

function resolveNow(now = new Date()) {
  return now instanceof Date ? now : new Date(now);
}

function isWithinEventWindow(row, now = new Date()) {
  const resolvedNow = resolveNow(now);
  const startAt = row.start_at ? new Date(row.start_at) : null;
  const endAt = row.end_at ? new Date(row.end_at) : null;

  if (!startAt || !endAt) {
    return false;
  }

  return resolvedNow >= startAt && resolvedNow <= endAt;
}

function deriveButtonState(row, now) {
  const hasRegistration = Boolean(row.registration_status);
  const isSignedIn = row.signin_status === 'signed_in';
  const hasFeedback = Boolean(row.feedback_id);
  const feedbackRejected = row.feedback_review_status === 'rejected';
  const canRegister = !hasRegistration && row.signup_status === 'open';

  return {
    canRegister,
    canCancelRegistration: row.registration_status === 'registered',
    canSignin:
      row.registration_status === 'registered' &&
      row.status !== 'finished' &&
      isWithinEventWindow(row, now),
    canSubmitFeedback: isSignedIn && !hasFeedback && row.feedback_enabled === 1,
    canResubmitFeedback: feedbackRejected
  };
}

function matchesMyActivitiesStatusFilter(item, status) {
  if (!status) {
    return true;
  }

  if (status === 'registered') {
    return item.registrationStatus === 'registered' && item.signinStatus === 'not_signed_in';
  }

  if (status === 'signed_in' || status === 'feedback_pending') {
    return item.signinStatus === 'signed_in' && item.feedbackStatus === 'not_submitted';
  }

  if (status === 'feedback_submitted') {
    return item.feedbackReviewStatus === 'pending';
  }

  if (status === 'feedback_rejected') {
    return item.feedbackReviewStatus === 'rejected';
  }

  if (status === 'feedback_approved') {
    return item.feedbackReviewStatus === 'approved';
  }

  return true;
}

export function listMemberActivities(db, userId, query) {
  const pagination = parsePagination(query);
  const result = findMemberActivities(db, {
    userId,
    status: query.status,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map(mapMemberActivity),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function listMyActivities(db, userId, query) {
  const pagination = parsePagination(query);
  const items = findMyActivities(db, { userId })
    .map(mapMyActivity)
    .filter((item) => matchesMyActivitiesStatusFilter(item, query.status));

  return {
    items: items.slice(pagination.offset, pagination.offset + pagination.pageSize),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: items.length
  };
}

export function getMemberActivityDetail(db, userId, activityId, options = {}) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const row = findMemberActivityDetail(db, {
    activityId: numericActivityId,
    userId
  });

  if (!row) {
    const error = new Error('Activity not found');
    error.statusCode = 404;
    throw error;
  }

  return {
    activityId: row.id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    coverUrl: row.cover_url,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    signupStartAt: row.signup_start_at,
    signupEndAt: row.signup_end_at,
    signupStatus: row.signup_status,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    registrationStatus: row.registration_status ?? null,
    signinStatus: row.signin_status,
    feedbackStatus: deriveFeedbackStatus(row),
    feedbackReviewStatus: row.feedback_review_status ?? null,
    ...deriveButtonState(row, options.now)
  };
}

export function registerMemberActivity(db, userId, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const activity = findActivityById(db, numericActivityId);

  if (!activity) {
    const error = new Error('Activity not found');
    error.statusCode = 404;
    throw error;
  }

  if (activity.signup_status !== 'open') {
    const error = new Error('Activity signup is not open');
    error.statusCode = 400;
    throw error;
  }

  if (activity.registered_count >= activity.capacity) {
    const error = new Error('Activity is full');
    error.statusCode = 400;
    throw error;
  }

  const existingRegistration = findActiveActivityRegistration(db, {
    activityId: numericActivityId,
    userId
  });

  if (existingRegistration) {
    const error = new Error('Activity already registered');
    error.statusCode = 409;
    throw error;
  }

  const cancelledRegistration = findActivityRegistration(db, {
    activityId: numericActivityId,
    userId
  });

  const transaction = db.transaction(() => {
    let registration;

    if (cancelledRegistration) {
      reactivateActivityRegistration(db, {
        registrationId: cancelledRegistration.id
      });
      registration = {
        id: cancelledRegistration.id,
        activityId: numericActivityId,
        userId,
        status: 'registered'
      };
    } else {
      registration = createActivityRegistration(db, {
        activityId: numericActivityId,
        userId
      });
    }

    incrementActivityRegisteredCount(db, numericActivityId);

    const rule = findRegisterPointsRule(db, numericActivityId);
    const existingGrant = findPointsGrantRecord(db, {
      userId,
      ruleCode: rule.ruleCode,
      bizType: 'activity_register',
      bizId: registration.id
    });
    let pointsGranted = 0;

    if (!existingGrant) {
      const account = ensureMemberPointsAccount(db, userId);
      const availablePoints = account.available_points + rule.points;
      const earnedPoints = account.earned_points + rule.points;

      createPointsGrantRecord(db, {
        userId,
        ruleCode: rule.ruleCode,
        bizType: 'activity_register',
        bizId: registration.id,
        points: rule.points
      });

      createPointsLedgerEntry(db, {
        userId,
        bizType: 'activity_register',
        bizId: registration.id,
        pointsDelta: rule.points,
        balanceAfter: availablePoints,
        remark: `${activity.title}报名积分`
      });

      updateMemberPointsAccount(db, {
        userId,
        availablePoints,
        earnedPoints
      });

      pointsGranted = rule.points;
    }

    return {
      activityId: numericActivityId,
      registrationId: registration.id,
      userId,
      registrationStatus: registration.status,
      pointsGranted
    };
  });

  return transaction();
}

export function cancelMemberActivityRegistration(db, userId, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const registration = findActiveActivityRegistration(db, {
    activityId: numericActivityId,
    userId
  });

  if (!registration || registration.status !== 'registered') {
    if (registration?.status === 'signed_in') {
      const error = new Error('Signed-in registration cannot be cancelled');
      error.statusCode = 409;
      throw error;
    }

    const error = new Error('Active registration not found');
    error.statusCode = 404;
    throw error;
  }

  const activity = findActivityById(db, numericActivityId);

  if (!activity) {
    const error = new Error('Active registration not found');
    error.statusCode = 404;
    throw error;
  }

  const transaction = db.transaction(() => {
    cancelActivityRegistration(db, {
      registrationId: registration.id
    });

    decrementActivityRegisteredCount(db, numericActivityId);

    return {
      activityId: numericActivityId,
      registrationId: registration.id,
      registrationStatus: 'cancelled'
    };
  });

  return transaction();
}

function isWithinQrWindow(qr, now = new Date()) {
  const resolvedNow = resolveNow(now);
  const validFrom = qr.valid_from ? new Date(qr.valid_from) : null;
  const validTo = qr.valid_to ? new Date(qr.valid_to) : null;

  if (!validFrom || !validTo) {
    return false;
  }

  return resolvedNow >= validFrom && resolvedNow <= validTo;
}

export function signinMemberActivity(db, userId, activityId, body, options = {}) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const activity = findActivityById(db, numericActivityId);

  if (!activity) {
    const error = new Error('Activity not found');
    error.statusCode = 404;
    throw error;
  }

  const registration = findActiveActivityRegistration(db, {
    activityId: numericActivityId,
    userId
  });

  if (!registration) {
    const error = new Error('Activity registration is required before sign-in');
    error.statusCode = 400;
    throw error;
  }

  if (registration.status === 'signed_in' || findSigninRecord(db, { activityId: numericActivityId, userId })) {
    const error = new Error('Activity already signed in');
    error.statusCode = 409;
    throw error;
  }

  const qrCode = body?.qrCode?.trim();

  if (!qrCode) {
    const error = new Error('Sign-in QR code is required');
    error.statusCode = 400;
    throw error;
  }

  const signinQr = findSigninQr(db, {
    activityId: numericActivityId,
    code: qrCode
  });

  if (!signinQr || signinQr.status !== 'enabled') {
    const error = new Error('Sign-in QR code is invalid');
    error.statusCode = 400;
    throw error;
  }

  if (!isWithinQrWindow(signinQr, options.now)) {
    const error = new Error('Sign-in QR code is expired');
    error.statusCode = 400;
    throw error;
  }

  const transaction = db.transaction(() => {
    const signinRecord = createSigninRecord(db, {
      activityId: numericActivityId,
      userId,
      registrationId: registration.id,
      signinMethod: 'qr'
    });

    updateRegistrationStatus(db, {
      registrationId: registration.id,
      status: 'signed_in'
    });

    const rule = findSigninPointsRule(db, numericActivityId);
    const account = ensureMemberPointsAccount(db, userId);
    const availablePoints = account.available_points + rule.points;
    const earnedPoints = account.earned_points + rule.points;

    createPointsGrantRecord(db, {
      userId,
      ruleCode: rule.ruleCode,
      bizType: 'activity_signin',
      bizId: signinRecord.id,
      points: rule.points
    });

    createPointsLedgerEntry(db, {
      userId,
      bizType: 'activity_signin',
      bizId: signinRecord.id,
      pointsDelta: rule.points,
      balanceAfter: availablePoints,
      remark: `${activity.title}签到积分`
    });

    updateMemberPointsAccount(db, {
      userId,
      availablePoints,
      earnedPoints
    });

    return {
      activityId: numericActivityId,
      signinRecordId: signinRecord.id,
      userId,
      registrationStatus: 'signed_in',
      signinMethod: signinRecord.signinMethod,
      pointsGranted: rule.points
    };
  });

  return transaction();
}

function normalizeFileIdList(fileIds) {
  if (!Array.isArray(fileIds)) {
    return [];
  }

  return fileIds
    .map((value) => Number.parseInt(String(value), 10))
    .filter((value) => !Number.isNaN(value) && value > 0);
}

function validateFeedbackImages(db, imageFileIds) {
  const uniqueImageFileIds = [...new Set(imageFileIds)];

  if (uniqueImageFileIds.length > feedbackImageMaxCount) {
    const error = new Error(`Activity feedback supports at most ${feedbackImageMaxCount} images`);
    error.statusCode = 400;
    throw error;
  }

  const assets = findFileAssetsByIds(db, uniqueImageFileIds);
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));

  for (const fileId of uniqueImageFileIds) {
    const asset = assetById.get(fileId);

    if (!asset || asset.status !== 'uploaded' || !allowedFeedbackImageTypes.has(asset.mime_type)) {
      const error = new Error('Activity feedback images must reference uploaded image assets');
      error.statusCode = 400;
      throw error;
    }
  }

  return uniqueImageFileIds;
}

function createFeedbackSubmission(
  db,
  userId,
  activityId,
  body,
  { requireRejectedLatest = false } = {}
) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const activity = findMemberActivityDetail(db, {
    activityId: numericActivityId,
    userId
  });

  if (!activity) {
    const error = new Error('Activity not found');
    error.statusCode = 404;
    throw error;
  }

  if (!activity.registration_id) {
    const error = new Error('Activity registration is required before feedback submission');
    error.statusCode = 400;
    throw error;
  }

  if (activity.signin_status !== 'signed_in') {
    const error = new Error('Activity sign-in is required before feedback submission');
    error.statusCode = 400;
    throw error;
  }

  if (activity.feedback_enabled !== 1) {
    const error = new Error('Activity feedback is not enabled');
    error.statusCode = 400;
    throw error;
  }

  const latestFeedback = findLatestActivityFeedback(db, {
    activityId: numericActivityId,
    userId
  });

  if (requireRejectedLatest && (!latestFeedback || latestFeedback.review_status !== 'rejected')) {
    const error = new Error('Latest activity feedback is not eligible for resubmission');
    error.statusCode = 409;
    throw error;
  }

  if (!requireRejectedLatest && latestFeedback && latestFeedback.review_status !== 'rejected') {
    const error = new Error('Activity feedback already submitted');
    error.statusCode = 409;
    throw error;
  }

  const content = body?.content?.trim() ?? '';
  const imageFileIds = validateFeedbackImages(db, normalizeFileIdList(body?.imageFileIds));
  const videoFileIds = normalizeFileIdList(body?.videoFileIds);

  if (videoFileIds.length > 0) {
    const error = new Error('Activity feedback video upload is not enabled yet');
    error.statusCode = 400;
    throw error;
  }

  const transaction = db.transaction(() => {
    const signinRecord = findSigninRecord(db, {
      activityId: numericActivityId,
      userId
    });
    const feedback = createActivityFeedback(db, {
      activityId: numericActivityId,
      userId,
      registrationId: activity.registration_id,
      signinRecordId: signinRecord?.id ?? null,
      content,
      resubmitFromId: requireRejectedLatest ? latestFeedback.id : null,
      revisionNo: requireRejectedLatest ? latestFeedback.revision_no + 1 : 1
    });

    createActivityFeedbackMedia(db, {
      feedbackId: feedback.id,
      imageFileIds,
      videoFileIds
    });

    const rule = findFeedbackPointsRule(db, numericActivityId);
    const account = ensureMemberPointsAccount(db, userId);
    const availablePoints = account.available_points + rule.points;
    const earnedPoints = account.earned_points + rule.points;

    createPointsGrantRecord(db, {
      userId,
      ruleCode: rule.ruleCode,
      bizType: 'activity_feedback_grant',
      bizId: feedback.id,
      points: rule.points
    });

    createPointsLedgerEntry(db, {
      userId,
      bizType: 'activity_feedback_grant',
      bizId: feedback.id,
      pointsDelta: rule.points,
      balanceAfter: availablePoints,
      remark: `${activity.title}反馈积分`
    });

    updateMemberPointsAccount(db, {
      userId,
      availablePoints,
      earnedPoints
    });

    return {
      activityId: numericActivityId,
      feedbackId: feedback.id,
      userId,
      reviewStatus: feedback.reviewStatus,
      pointsGranted: rule.points
    };
  });

  return transaction();
}

export function submitMemberActivityFeedback(db, userId, activityId, body) {
  return createFeedbackSubmission(db, userId, activityId, body);
}

export function resubmitMemberActivityFeedback(db, userId, activityId, body) {
  return createFeedbackSubmission(db, userId, activityId, body, {
    requireRejectedLatest: true
  });
}

export function getMemberActivityFeedback(db, userId, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const feedback = findLatestActivityFeedback(db, {
    activityId: numericActivityId,
    userId
  });

  if (!feedback) {
    const error = new Error('Activity feedback not found');
    error.statusCode = 404;
    throw error;
  }

  const mediaRows = findActivityFeedbackMedia(db, feedback.id);
  const pointsSummary = findFeedbackPointsSummary(db, {
    userId,
    feedbackId: feedback.id
  });

  return {
    feedbackId: feedback.id,
    content: feedback.content,
    reviewStatus: feedback.review_status,
    rejectReason: feedback.reject_reason ?? null,
    submittedAt: feedback.submitted_at,
    images: mediaRows
      .filter((item) => item.media_type === 'image')
      .map((item) => ({
        fileId: item.file_id,
        url: item.url
      })),
    videos: mediaRows
      .filter((item) => item.media_type === 'video')
      .map((item) => ({
        fileId: item.file_id,
        url: item.url
      })),
    ...pointsSummary
  };
}
