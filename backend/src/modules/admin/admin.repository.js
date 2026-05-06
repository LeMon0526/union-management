function buildAdminActivitiesWhereClause({ keyword, status, signupStatus }) {
  const clauses = [];
  const params = [];

  if (keyword) {
    clauses.push('(a.title LIKE ? OR a.summary LIKE ? OR a.location LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }

  if (status) {
    clauses.push('a.status = ?');
    params.push(status);
  }

  if (signupStatus) {
    clauses.push('a.signup_status = ?');
    params.push(signupStatus);
  }

  return {
    clause: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params
  };
}

function buildAdminFeedbacksWhereClause({ activityId, reviewStatus, keyword }) {
  const clauses = ['af.activity_id = ?', 'af.deleted_at IS NULL'];
  const params = [activityId];

  if (reviewStatus) {
    clauses.push('af.review_status = ?');
    params.push(reviewStatus);
  }

  if (keyword) {
    clauses.push('(u.name LIKE ? OR af.content LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  return {
    clause: `WHERE ${clauses.join(' AND ')}`,
    params
  };
}

function buildActivityRegistrationsWhereClause({ activityId, status, keyword }) {
  const clauses = ['ar.activity_id = ?'];
  const params = [activityId];

  if (status) {
    clauses.push('ar.status = ?');
    params.push(status);
  }

  if (keyword) {
    clauses.push('(u.name LIKE ? OR u.mobile LIKE ? OR u.identity_card LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }

  return {
    clause: `WHERE ${clauses.join(' AND ')}`,
    params
  };
}

export function findAdminActivities(db, { keyword, status, signupStatus, limit, offset }) {
  const { clause, params } = buildAdminActivitiesWhereClause({
    keyword,
    status,
    signupStatus
  });

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM activity a
        ${clause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          a.id,
          a.title,
          a.location,
          a.start_at,
          a.end_at,
          a.signup_start_at,
          a.signup_end_at,
          a.capacity,
          a.registered_count,
          a.status,
          a.signup_status,
          a.feedback_enabled,
          a.created_at
        FROM activity a
        ${clause}
        ORDER BY a.start_at DESC, a.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findFileAssetsByIds(db, fileIds) {
  if (fileIds.length === 0) {
    return [];
  }

  const placeholders = fileIds.map(() => '?').join(', ');

  return db
    .prepare(
      `
        SELECT
          id,
          mime_type
        FROM file_asset
        WHERE id IN (${placeholders})
      `
    )
    .all(...fileIds);
}

export function createOperationLog(db, { module, bizId, action, operatorId, detail }) {
  db.prepare(
    `
      INSERT INTO operation_log (
        module,
        biz_id,
        action,
        operator_id,
        detail
      ) VALUES (?, ?, ?, ?, ?)
    `
  ).run(module, String(bizId), action, operatorId, detail);
}

export function findAdminOperationLogs(
  db,
  { module, action, operatorId, dateFrom, dateTo, limit, offset }
) {
  const clauses = [];
  const params = [];

  if (module) {
    clauses.push('ol.module = ?');
    params.push(module);
  }

  if (action) {
    clauses.push('ol.action = ?');
    params.push(action);
  }

  if (operatorId) {
    clauses.push('ol.operator_id = ?');
    params.push(operatorId);
  }

  if (dateFrom) {
    clauses.push('ol.created_at >= ?');
    params.push(dateFrom);
  }

  if (dateTo) {
    clauses.push('ol.created_at <= ?');
    params.push(dateTo);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM operation_log ol
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          ol.id,
          ol.module,
          ol.biz_id,
          ol.action,
          ol.operator_id,
          ol.detail,
          ol.created_at,
          u.name AS operator_name
        FROM operation_log ol
        LEFT JOIN user u
          ON u.id = ol.operator_id
        ${whereClause}
        ORDER BY ol.created_at DESC, ol.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function createAdminActivity(
  db,
  {
    title,
    summary,
    content,
    location,
    coverFileId,
    startAt,
    endAt,
    signupStartAt,
    signupEndAt,
    capacity,
    status,
    signupStatus,
    feedbackEnabled,
    feedbackStartAt,
    feedbackEndAt,
    adminUserId
  }
) {
  const result = db
    .prepare(
      `
        INSERT INTO activity (
          title,
          summary,
          content,
          location,
          cover_file_id,
          start_at,
          end_at,
          signup_start_at,
          signup_end_at,
          capacity,
          status,
          signup_status,
          feedback_enabled,
          feedback_start_at,
          feedback_end_at,
          created_by,
          updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      title,
      summary,
      content,
      location,
      coverFileId,
      startAt,
      endAt,
      signupStartAt,
      signupEndAt,
      capacity,
      status,
      signupStatus,
      feedbackEnabled,
      feedbackStartAt,
      feedbackEndAt,
      adminUserId,
      adminUserId
    );

  return Number(result.lastInsertRowid);
}

export function updateAdminActivity(
  db,
  {
    activityId,
    title,
    summary,
    content,
    location,
    coverFileId,
    startAt,
    endAt,
    signupStartAt,
    signupEndAt,
    capacity,
    status,
    signupStatus,
    feedbackEnabled,
    feedbackStartAt,
    feedbackEndAt,
    adminUserId
  }
) {
  db.prepare(
    `
      UPDATE activity
      SET title = ?,
          summary = ?,
          content = ?,
          location = ?,
          cover_file_id = ?,
          start_at = ?,
          end_at = ?,
          signup_start_at = ?,
          signup_end_at = ?,
          capacity = ?,
          status = ?,
          signup_status = ?,
          feedback_enabled = ?,
          feedback_start_at = ?,
          feedback_end_at = ?,
          updated_by = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(
    title,
    summary,
    content,
    location,
    coverFileId,
    startAt,
    endAt,
    signupStartAt,
    signupEndAt,
    capacity,
    status,
    signupStatus,
    feedbackEnabled,
    feedbackStartAt,
    feedbackEndAt,
    adminUserId,
    activityId
  );
}

export function deleteActivityMediaForAdmin(db, activityId) {
  db.prepare(
    `
      DELETE FROM activity_media
      WHERE activity_id = ?
    `
  ).run(activityId);
}

export function createActivityMediaRecord(
  db,
  { activityId, fileId, mediaType, purpose, sort }
) {
  db.prepare(
    `
      INSERT INTO activity_media (
        activity_id,
        file_id,
        media_type,
        purpose,
        sort
      ) VALUES (?, ?, ?, ?, ?)
    `
  ).run(activityId, fileId, mediaType, purpose, sort);
}

export function findActivityGalleryMediaForAdmin(db, activityId) {
  return db
    .prepare(
      `
        SELECT
          file_id
        FROM activity_media
        WHERE activity_id = ?
          AND purpose = 'gallery'
        ORDER BY sort ASC, id ASC
      `
    )
    .all(activityId);
}

export function findActivityRegistrationsForAdmin(
  db,
  { activityId, status, keyword, limit, offset }
) {
  const { clause: whereClause, params } = buildActivityRegistrationsWhereClause({
    activityId,
    status,
    keyword
  });

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM activity_registration ar
        INNER JOIN user u
          ON u.id = ar.user_id
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          ar.id,
          ar.user_id,
          ar.status,
          ar.registered_at,
          ar.cancelled_at,
          ar.cancel_reason,
          u.name AS user_name,
          u.mobile,
          u.identity_card,
          u.employee_no,
          d.name AS department_name,
          sr.id AS signin_record_id,
          sr.status AS signin_status,
          sr.signin_at,
          (
            SELECT af.review_status
            FROM activity_feedback af
            WHERE af.registration_id = ar.id
              AND af.deleted_at IS NULL
            ORDER BY af.revision_no DESC, af.id DESC
            LIMIT 1
          ) AS feedback_status
        FROM activity_registration ar
        INNER JOIN user u
          ON u.id = ar.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        LEFT JOIN activity_signin_record sr
          ON sr.registration_id = ar.id
        ${whereClause}
        ORDER BY ar.registered_at ASC, ar.id ASC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findActivityRegistrationExportRowsForAdmin(db, { activityId, status, keyword }) {
  const { clause: whereClause, params } = buildActivityRegistrationsWhereClause({
    activityId,
    status,
    keyword
  });

  return db
    .prepare(
      `
        SELECT
          ar.id,
          ar.user_id,
          ar.status,
          ar.registered_at,
          ar.cancelled_at,
          ar.cancel_reason,
          u.name AS user_name,
          u.mobile,
          u.identity_card,
          u.employee_no,
          d.name AS department_name,
          sr.status AS signin_status,
          sr.signin_at,
          (
            SELECT af.review_status
            FROM activity_feedback af
            WHERE af.registration_id = ar.id
              AND af.deleted_at IS NULL
            ORDER BY af.revision_no DESC, af.id DESC
            LIMIT 1
          ) AS feedback_status
        FROM activity_registration ar
        INNER JOIN user u
          ON u.id = ar.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        LEFT JOIN activity_signin_record sr
          ON sr.registration_id = ar.id
        ${whereClause}
        ORDER BY ar.registered_at ASC, ar.id ASC
      `
    )
    .all(...params);
}

export function findAdminRewards(db, { keyword, status, limit, offset }) {
  const clauses = [];
  const params = [];

  if (keyword) {
    clauses.push('(ri.name LIKE ? OR ri.description LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  if (status) {
    clauses.push('ri.status = ?');
    params.push(status);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM reward_item ri
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          ri.id,
          ri.name,
          ri.description,
          ri.level,
          ri.points_cost,
          ri.stock,
          ri.reserved_stock,
          ri.available_stock,
          ri.cover_file_id,
          ri.exchange_start_at,
          ri.exchange_end_at,
          ri.status,
          ri.sort,
          fa.url AS cover_url
        FROM reward_item ri
        LEFT JOIN file_asset fa
          ON fa.id = ri.cover_file_id
        ${whereClause}
        ORDER BY ri.sort ASC, ri.id ASC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findRewardByIdForAdmin(db, rewardId) {
  return db
    .prepare(
      `
        SELECT
          id,
          name,
          description,
          level,
          points_cost,
          stock,
          reserved_stock,
          available_stock,
          cover_file_id,
          exchange_start_at,
          exchange_end_at,
          status,
          sort
        FROM reward_item
        WHERE id = ?
      `
    )
    .get(rewardId);
}

export function findRewardGalleryMediaForAdmin(db, rewardId) {
  return db
    .prepare(
      `
        SELECT
          file_id
        FROM reward_item_media
        WHERE reward_item_id = ?
        ORDER BY sort ASC, id ASC
      `
    )
    .all(rewardId);
}

export function createAdminReward(
  db,
  {
    name,
    description,
    level,
    pointsCost,
    stock,
    availableStock,
    coverFileId,
    exchangeStartAt,
    exchangeEndAt,
    status,
    sort
  }
) {
  const result = db
    .prepare(
      `
        INSERT INTO reward_item (
          name,
          description,
          level,
          points_cost,
          stock,
          reserved_stock,
          available_stock,
          cover_file_id,
          exchange_start_at,
          exchange_end_at,
          status,
          sort
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      name,
      description,
      level,
      pointsCost,
      stock,
      availableStock,
      coverFileId,
      exchangeStartAt,
      exchangeEndAt,
      status,
      sort
    );

  return Number(result.lastInsertRowid);
}

export function updateAdminReward(
  db,
  {
    rewardId,
    name,
    description,
    level,
    stock,
    availableStock,
    coverFileId,
    exchangeStartAt,
    exchangeEndAt,
    status,
    sort
  }
) {
  db.prepare(
    `
      UPDATE reward_item
      SET name = ?,
          description = ?,
          level = ?,
          stock = ?,
          available_stock = ?,
          cover_file_id = ?,
          exchange_start_at = ?,
          exchange_end_at = ?,
          status = ?,
          sort = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(
    name,
    description,
    level,
    stock,
    availableStock,
    coverFileId,
    exchangeStartAt,
    exchangeEndAt,
    status,
    sort,
    rewardId
  );
}

export function deleteRewardMediaForAdmin(db, rewardId) {
  db.prepare(
    `
      DELETE FROM reward_item_media
      WHERE reward_item_id = ?
    `
  ).run(rewardId);
}

export function createRewardMediaRecord(db, { rewardId, fileId, sort }) {
  db.prepare(
    `
      INSERT INTO reward_item_media (
        reward_item_id,
        file_id,
        sort
      ) VALUES (?, ?, ?)
    `
  ).run(rewardId, fileId, sort);
}

export function findActivitySigninsForAdmin(
  db,
  { activityId, status, keyword, limit, offset }
) {
  const clauses = ['sr.activity_id = ?'];
  const params = [activityId];

  if (status) {
    clauses.push('sr.status = ?');
    params.push(status);
  }

  if (keyword) {
    clauses.push('(u.name LIKE ? OR u.mobile LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  const whereClause = `WHERE ${clauses.join(' AND ')}`;

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM activity_signin_record sr
        INNER JOIN user u
          ON u.id = sr.user_id
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          sr.id,
          sr.registration_id,
          sr.user_id,
          sr.signin_method,
          sr.signin_at,
          sr.verified_by,
          sr.status,
          u.name AS user_name,
          u.mobile,
          d.name AS department_name,
          (
            SELECT af.review_status
            FROM activity_feedback af
            WHERE af.signin_record_id = sr.id
              AND af.deleted_at IS NULL
            ORDER BY af.revision_no DESC, af.id DESC
            LIMIT 1
          ) AS feedback_status
        FROM activity_signin_record sr
        INNER JOIN user u
          ON u.id = sr.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        ${whereClause}
        ORDER BY sr.signin_at ASC, sr.id ASC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findActivityFeedbacksForAdmin(
  db,
  { activityId, reviewStatus, keyword, limit, offset }
) {
  const { clause, params } = buildAdminFeedbacksWhereClause({
    activityId,
    reviewStatus,
    keyword
  });

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM activity_feedback af
        INNER JOIN user u
          ON u.id = af.user_id
        ${clause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          af.id,
          af.user_id,
          u.name AS user_name,
          d.name AS department_name,
          af.review_status,
          af.submitted_at,
          af.reject_reason,
          af.revision_no,
          COALESCE((
            SELECT SUM(mpl.points_delta)
            FROM member_points_ledger mpl
            WHERE mpl.user_id = af.user_id
              AND mpl.biz_type = 'activity_feedback_grant'
              AND mpl.biz_id = af.id
          ), 0) AS points_grant_amount,
          COALESCE((
            SELECT ABS(SUM(mpl.points_delta))
            FROM member_points_ledger mpl
            WHERE mpl.user_id = af.user_id
              AND mpl.biz_type = 'activity_feedback_reversal'
              AND mpl.biz_id = af.id
          ), 0) AS points_reversal_amount
        FROM activity_feedback af
        INNER JOIN user u
          ON u.id = af.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        ${clause}
        ORDER BY af.submitted_at DESC, af.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findAdminFeedbackDetail(db, feedbackId) {
  return db
    .prepare(
      `
        SELECT
          af.id,
          af.activity_id,
          af.user_id,
          af.content,
          af.review_status,
          af.reject_reason,
          af.resubmit_from_id,
          af.revision_no,
          af.submitted_at,
          a.title AS activity_title,
          u.name AS user_name,
          d.name AS department_name
        FROM activity_feedback af
        INNER JOIN activity a
          ON a.id = af.activity_id
        INNER JOIN user u
          ON u.id = af.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        WHERE af.id = ?
          AND af.deleted_at IS NULL
      `
    )
    .get(feedbackId);
}

export function findAdminFeedbackMedia(db, feedbackId) {
  return db
    .prepare(
      `
        SELECT
          afm.file_id,
          afm.media_type,
          afm.sort,
          fa.url,
          fa.duration
        FROM activity_feedback_media afm
        INNER JOIN file_asset fa
          ON fa.id = afm.file_id
        WHERE afm.feedback_id = ?
        ORDER BY afm.sort ASC, afm.id ASC
      `
    )
    .all(feedbackId);
}

export function findFeedbackReviewLogs(db, feedbackId) {
  return db
    .prepare(
      `
        SELECT
          afr.id,
          afr.action_type,
          afr.reason,
          afr.operator_id,
          u.name AS operator_name,
          afr.created_at
        FROM activity_feedback_review_log afr
        LEFT JOIN user u
          ON u.id = afr.operator_id
        WHERE afr.feedback_id = ?
        ORDER BY afr.created_at ASC, afr.id ASC
      `
    )
    .all(feedbackId);
}

export function findFeedbackGrantRecord(db, { userId, feedbackId }) {
  return db
    .prepare(
      `
        SELECT
          mgr.id,
          mgr.biz_id,
          mgr.points,
          mgr.granted_at AS created_at
        FROM member_points_grant_record mgr
        WHERE mgr.user_id = ?
          AND mgr.biz_type = 'activity_feedback_grant'
          AND mgr.biz_id = ?
        ORDER BY mgr.id DESC
        LIMIT 1
      `
    )
    .get(userId, feedbackId);
}

export function findFeedbackReversalRecord(db, { userId, feedbackId }) {
  return db
    .prepare(
      `
        SELECT
          mpl.id,
          mpl.biz_id,
          ABS(mpl.points_delta) AS points,
          mpl.created_by,
          mpl.created_at
        FROM member_points_ledger mpl
        WHERE mpl.user_id = ?
          AND mpl.biz_type = 'activity_feedback_reversal'
          AND mpl.biz_id = ?
        ORDER BY mpl.id DESC
        LIMIT 1
      `
    )
    .get(userId, feedbackId);
}

export function updateFeedbackReviewStatus(db, { feedbackId, reviewStatus, rejectReason }) {
  db.prepare(
    `
      UPDATE activity_feedback
      SET review_status = ?,
          reject_reason = ?
      WHERE id = ?
    `
  ).run(reviewStatus, rejectReason, feedbackId);
}

export function createFeedbackReviewLog(db, { feedbackId, actionType, reason, operatorId }) {
  db.prepare(
    `
      INSERT INTO activity_feedback_review_log (
        feedback_id,
        action_type,
        reason,
        operator_id
      ) VALUES (?, ?, ?, ?)
    `
  ).run(feedbackId, actionType, reason, operatorId);
}

export function findMemberPointsAccount(db, userId) {
  return db
    .prepare(
      `
        SELECT
          user_id,
          available_points,
          frozen_points,
          earned_points,
          spent_points,
          reversed_points
        FROM member_points_account
        WHERE user_id = ?
      `
    )
    .get(userId);
}

export function updateMemberPointsAccountForAdmin(
  db,
  { userId, availablePoints, reversedPoints }
) {
  db.prepare(
    `
      UPDATE member_points_account
      SET available_points = ?,
          reversed_points = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `
  ).run(availablePoints, reversedPoints, userId);
}

export function createAdminPointsLedgerEntry(
  db,
  { userId, bizType, bizId, pointsDelta, balanceAfter, remark, createdBy }
) {
  db.prepare(
    `
      INSERT INTO member_points_ledger (
        user_id,
        change_type,
        biz_type,
        biz_id,
        points_delta,
        balance_after,
        remark,
        created_by
      ) VALUES (?, 'reverse', ?, ?, ?, ?, ?, ?)
    `
  ).run(userId, bizType, bizId, pointsDelta, balanceAfter, remark, createdBy);
}

export function findAdminRewardRedemptions(
  db,
  { status, keyword, limit, offset }
) {
  const clauses = [];
  const params = [];

  if (status) {
    clauses.push('rr.status = ?');
    params.push(status);
  }

  if (keyword) {
    clauses.push('(u.name LIKE ? OR ri.name LIKE ? OR rr.redeem_no LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM reward_redemption rr
        INNER JOIN user u
          ON u.id = rr.user_id
        INNER JOIN reward_item ri
          ON ri.id = rr.reward_item_id
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          rr.id,
          rr.redeem_no,
          rr.user_id,
          u.name AS user_name,
          rr.reward_item_id,
          ri.name AS reward_name,
          rr.points_cost,
          rr.quantity,
          rr.status,
          rr.applied_at
        FROM reward_redemption rr
        INNER JOIN user u
          ON u.id = rr.user_id
        INNER JOIN reward_item ri
          ON ri.id = rr.reward_item_id
        ${whereClause}
        ORDER BY rr.applied_at DESC, rr.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findAdminRewardRedemptionDetail(db, redemptionId) {
  return db
    .prepare(
      `
        SELECT
          rr.id,
          rr.redeem_no,
          rr.user_id,
          rr.reward_item_id,
          rr.points_cost,
          rr.quantity,
          rr.status,
          rr.receiver_name,
          rr.receiver_mobile,
          rr.receiver_province,
          rr.receiver_city,
          rr.receiver_district,
          rr.receiver_address,
          rr.remark,
          rr.applied_at,
          rr.approved_at,
          rr.shipped_at,
          rr.completed_at,
          rr.rejected_at,
          rr.rejection_reason,
          u.name AS user_name,
          d.name AS department_name,
          ri.name AS reward_name,
          ri.description AS reward_description,
          ri.cover_file_id,
          fa.url AS cover_url
        FROM reward_redemption rr
        INNER JOIN user u
          ON u.id = rr.user_id
        LEFT JOIN department d
          ON d.id = u.department_id
        INNER JOIN reward_item ri
          ON ri.id = rr.reward_item_id
        LEFT JOIN file_asset fa
          ON fa.id = ri.cover_file_id
        WHERE rr.id = ?
      `
    )
    .get(redemptionId);
}

export function findRewardRedemptionLogsForAdmin(db, redemptionId) {
  return db
    .prepare(
      `
        SELECT
          id,
          status,
          message,
          operator_id,
          created_at
        FROM reward_redemption_log
        WHERE redemption_id = ?
        ORDER BY created_at ASC, id ASC
      `
    )
    .all(redemptionId);
}

export function findRewardShippingForAdmin(db, redemptionId) {
  return db
    .prepare(
      `
        SELECT
          company,
          tracking_no,
          shipped_at,
          confirmed_at,
          status
        FROM reward_shipping
        WHERE redemption_id = ?
      `
    )
    .get(redemptionId);
}

export function findRewardPointsSpendRecord(db, { userId, redemptionId }) {
  return db
    .prepare(
      `
        SELECT
          id,
          ABS(points_delta) AS points,
          balance_after,
          created_by,
          created_at
        FROM member_points_ledger
        WHERE user_id = ?
          AND biz_type = 'reward_redemption_spend'
          AND biz_id = ?
        ORDER BY id DESC
        LIMIT 1
      `
    )
    .get(userId, redemptionId);
}

export function findRewardPointsRefundRecord(db, { userId, redemptionId }) {
  return db
    .prepare(
      `
        SELECT
          id,
          points_delta AS points,
          balance_after,
          created_by,
          created_at
        FROM member_points_ledger
        WHERE user_id = ?
          AND biz_type = 'reward_redemption_refund'
          AND biz_id = ?
        ORDER BY id DESC
        LIMIT 1
      `
    )
    .get(userId, redemptionId);
}

export function updateRewardRedemptionStatus(
  db,
  { redemptionId, status, approvedAt, shippedAt, rejectedAt, rejectionReason }
) {
  db.prepare(
    `
      UPDATE reward_redemption
      SET status = ?,
          approved_at = ?,
          shipped_at = ?,
          rejected_at = ?,
          rejection_reason = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(status, approvedAt, shippedAt, rejectedAt, rejectionReason, redemptionId);
}

export function createAdminRewardRedemptionLog(
  db,
  { redemptionId, status, message, operatorId }
) {
  db.prepare(
    `
      INSERT INTO reward_redemption_log (
        redemption_id,
        status,
        message,
        operator_id
      ) VALUES (?, ?, ?, ?)
    `
  ).run(redemptionId, status, message, operatorId);
}

export function createRewardInventoryLog(
  db,
  { rewardItemId, changeType, quantityDelta, bizType, bizId }
) {
  db.prepare(
    `
      INSERT INTO reward_inventory_log (
        reward_item_id,
        change_type,
        quantity_delta,
        biz_type,
        biz_id
      ) VALUES (?, ?, ?, ?, ?)
    `
  ).run(rewardItemId, changeType, quantityDelta, bizType, bizId);
}

export function createRewardShippingRecord(
  db,
  { redemptionId, company, trackingNo, shippedAt }
) {
  db.prepare(
    `
      INSERT INTO reward_shipping (
        redemption_id,
        company,
        tracking_no,
        shipped_at,
        status
      ) VALUES (?, ?, ?, ?, 'shipped')
    `
  ).run(redemptionId, company, trackingNo, shippedAt);
}

export function updateRewardInventoryForShipment(db, { rewardItemId, quantity }) {
  db.prepare(
    `
      UPDATE reward_item
      SET stock = stock - ?,
          reserved_stock = reserved_stock - ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(quantity, quantity, rewardItemId);
}

export function releaseRewardStockReservation(db, { rewardItemId, quantity }) {
  db.prepare(
    `
      UPDATE reward_item
      SET reserved_stock = reserved_stock - ?,
          available_stock = available_stock + ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(quantity, quantity, rewardItemId);
}

export function createRewardRefundLedgerEntry(
  db,
  { userId, redemptionId, pointsDelta, balanceAfter, remark, createdBy }
) {
  db.prepare(
    `
      INSERT INTO member_points_ledger (
        user_id,
        change_type,
        biz_type,
        biz_id,
        points_delta,
        balance_after,
        remark,
        created_by
      ) VALUES (?, 'refund', 'reward_redemption_refund', ?, ?, ?, ?, ?)
    `
  ).run(userId, redemptionId, pointsDelta, balanceAfter, remark, createdBy);
}

export function updateMemberPointsForRefund(db, { userId, availablePoints, spentPoints }) {
  db.prepare(
    `
      UPDATE member_points_account
      SET available_points = ?,
          spent_points = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `
  ).run(availablePoints, spentPoints, userId);
}

export function findPointsRules(db) {
  return db
    .prepare(
      `
        SELECT
          rule_code,
          rule_name,
          points,
          daily_limit,
          status,
          effective_from,
          effective_to
        FROM points_rule
        ORDER BY id ASC
      `
    )
    .all();
}

export function findPointsRuleByCode(db, ruleCode) {
  return db
    .prepare(
      `
        SELECT
          rule_code,
          rule_name,
          points,
          daily_limit,
          status,
          effective_from,
          effective_to
        FROM points_rule
        WHERE rule_code = ?
      `
    )
    .get(ruleCode);
}

export function updatePointsRule(
  db,
  { ruleCode, points, dailyLimit, status, effectiveFrom, effectiveTo }
) {
  db.prepare(
    `
      UPDATE points_rule
      SET points = ?,
          daily_limit = ?,
          status = ?,
          effective_from = ?,
          effective_to = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE rule_code = ?
    `
  ).run(points, dailyLimit, status, effectiveFrom, effectiveTo, ruleCode);
}

export function findActivityByIdForAdmin(db, activityId) {
  return db
    .prepare(
      `
        SELECT
          id,
          title,
          summary,
          content,
          location,
          cover_file_id,
          start_at,
          end_at,
          signup_start_at,
          signup_end_at,
          capacity,
          registered_count,
          status,
          signup_status,
          feedback_enabled,
          feedback_start_at,
          feedback_end_at
        FROM activity
        WHERE id = ?
      `
    )
    .get(activityId);
}

export function findActivityPointsRules(db, activityId) {
  return db
    .prepare(
      `
        SELECT
          pr.rule_code,
          pr.rule_name,
          pr.points AS default_points,
          apr.points AS override_points,
          apr.status
        FROM points_rule pr
        LEFT JOIN activity_points_rule apr
          ON apr.activity_id = ?
         AND apr.rule_code = pr.rule_code
        ORDER BY pr.id ASC
      `
    )
    .all(activityId);
}

export function upsertActivityPointsRule(db, { activityId, ruleCode, points, status }) {
  db.prepare(
    `
      INSERT INTO activity_points_rule (
        activity_id,
        rule_code,
        points,
        status
      ) VALUES (?, ?, ?, ?)
      ON CONFLICT(activity_id, rule_code) DO UPDATE SET
        points = excluded.points,
        status = excluded.status,
        updated_at = CURRENT_TIMESTAMP
    `
  ).run(activityId, ruleCode, points, status);
}

export function findActivityPointsRuleByCode(db, { activityId, ruleCode }) {
  return db
    .prepare(
      `
        SELECT
          activity_id,
          rule_code,
          points,
          status
        FROM activity_points_rule
        WHERE activity_id = ?
          AND rule_code = ?
      `
    )
    .get(activityId, ruleCode);
}

export function findAdminPointsLedger(
  db,
  { userId, bizType, activityId, dateFrom, dateTo, limit, offset }
) {
  const clauses = [];
  const params = [];

  if (userId) {
    clauses.push('mpl.user_id = ?');
    params.push(userId);
  }

  if (bizType) {
    clauses.push('mpl.biz_type = ?');
    params.push(bizType);
  }

  if (activityId) {
    clauses.push(
      `(
        ar.activity_id = ?
        OR sr.activity_id = ?
        OR af.activity_id = ?
      )`
    );
    params.push(activityId, activityId, activityId);
  }

  if (dateFrom) {
    clauses.push('mpl.created_at >= ?');
    params.push(dateFrom);
  }

  if (dateTo) {
    clauses.push('mpl.created_at <= ?');
    params.push(dateTo);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const fromClause = `
    FROM member_points_ledger mpl
    INNER JOIN user u
      ON u.id = mpl.user_id
    LEFT JOIN activity_registration ar
      ON mpl.biz_type = 'activity_register'
     AND ar.id = mpl.biz_id
    LEFT JOIN activity_signin_record sr
      ON mpl.biz_type = 'activity_signin'
     AND sr.id = mpl.biz_id
    LEFT JOIN activity_feedback af
      ON mpl.biz_type IN ('activity_feedback_grant', 'activity_feedback_reversal')
     AND af.id = mpl.biz_id
  `;

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        ${fromClause}
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          mpl.id,
          mpl.user_id,
          u.name AS user_name,
          mpl.biz_type,
          mpl.biz_id,
          mpl.change_type,
          mpl.points_delta,
          mpl.balance_after,
          mpl.remark,
          mpl.created_by,
          mpl.created_at,
          COALESCE(ar.activity_id, sr.activity_id, af.activity_id) AS activity_id
        ${fromClause}
        ${whereClause}
        ORDER BY mpl.created_at DESC, mpl.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}
