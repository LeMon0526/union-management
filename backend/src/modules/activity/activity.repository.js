function buildActivityListWhereClause(status) {
  if (status === 'signup_open') {
    return {
      clause: 'WHERE a.signup_status = ?',
      params: ['open']
    };
  }

  if (status === 'upcoming') {
    return {
      clause: 'WHERE a.status = ?',
      params: ['published']
    };
  }

  if (status === 'finished') {
    return {
      clause: 'WHERE a.status = ?',
      params: ['finished']
    };
  }

  return {
    clause: '',
    params: []
  };
}

export function findMemberActivities(db, { userId, status, limit, offset }) {
  const { clause, params } = buildActivityListWhereClause(status);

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
          a.summary,
          a.location,
          a.start_at,
          a.end_at,
          a.signup_status,
          a.capacity,
          a.registered_count,
          fa.url AS cover_url,
          ar.status AS current_user_registration_status
        FROM activity a
        LEFT JOIN file_asset fa
          ON fa.id = a.cover_file_id
        LEFT JOIN activity_registration ar
          ON ar.activity_id = a.id
         AND ar.user_id = ?
         AND ar.status != 'cancelled'
        ${clause}
        ORDER BY a.start_at DESC, a.id DESC
        LIMIT ?
        OFFSET ?
      `
    )
    .all(userId, ...params, limit, offset);

  return {
    total: totalRow.total,
    rows
  };
}

export function findMyActivities(db, { userId }) {
  return db
    .prepare(
      `
        SELECT
          a.id,
          a.title,
          a.location,
          a.start_at,
          a.end_at,
          a.signup_status,
          fa.url AS cover_url,
          ar.status AS registration_status,
          CASE
            WHEN sr.id IS NOT NULL OR ar.status = 'signed_in' THEN 'signed_in'
            ELSE 'not_signed_in'
          END AS signin_status,
          af.id AS feedback_id,
          af.review_status AS feedback_review_status
        FROM activity_registration ar
        INNER JOIN activity a
          ON a.id = ar.activity_id
        LEFT JOIN file_asset fa
          ON fa.id = a.cover_file_id
        LEFT JOIN activity_signin_record sr
          ON sr.registration_id = ar.id
        LEFT JOIN activity_feedback af
          ON af.id = (
            SELECT af2.id
            FROM activity_feedback af2
            WHERE af2.activity_id = ar.activity_id
              AND af2.user_id = ar.user_id
              AND af2.deleted_at IS NULL
            ORDER BY af2.submitted_at DESC, af2.id DESC
            LIMIT 1
          )
        WHERE ar.user_id = ?
          AND ar.status != 'cancelled'
        ORDER BY a.start_at DESC, a.id DESC
      `
    )
    .all(userId);
}

export function findMemberActivityDetail(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT
          a.id,
          a.title,
          a.summary,
          a.content,
          a.location,
          a.start_at,
          a.end_at,
          a.signup_start_at,
          a.signup_end_at,
          a.signup_status,
          a.status,
          a.capacity,
          a.registered_count,
          a.feedback_enabled,
          a.feedback_start_at,
          a.feedback_end_at,
          fa.url AS cover_url,
          ar.id AS registration_id,
          ar.status AS registration_status,
          CASE
            WHEN sr.id IS NOT NULL OR ar.status = 'signed_in' THEN 'signed_in'
            ELSE 'not_signed_in'
          END AS signin_status,
          af.id AS feedback_id,
          af.review_status AS feedback_review_status
        FROM activity a
        LEFT JOIN file_asset fa
          ON fa.id = a.cover_file_id
        LEFT JOIN activity_registration ar
          ON ar.activity_id = a.id
         AND ar.user_id = ?
         AND ar.status != 'cancelled'
        LEFT JOIN activity_signin_record sr
          ON sr.registration_id = ar.id
        LEFT JOIN activity_feedback af
          ON af.id = (
            SELECT af2.id
            FROM activity_feedback af2
            WHERE af2.activity_id = a.id
              AND af2.user_id = ?
              AND af2.deleted_at IS NULL
            ORDER BY af2.submitted_at DESC, af2.id DESC
            LIMIT 1
          )
        WHERE a.id = ?
      `
    )
    .get(userId, userId, activityId);
}

export function findActivityById(db, activityId) {
  return db
    .prepare(
      `
        SELECT
          id,
          title,
          capacity,
          registered_count,
          signup_status
        FROM activity
        WHERE id = ?
      `
    )
    .get(activityId);
}

export function findActivityRegistration(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT id, status
        FROM activity_registration
        WHERE activity_id = ? AND user_id = ?
      `
    )
    .get(activityId, userId);
}

export function findActiveActivityRegistration(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT id, status
        FROM activity_registration
        WHERE activity_id = ?
          AND user_id = ?
          AND status != 'cancelled'
      `
    )
    .get(activityId, userId);
}

export function findSigninQr(db, { activityId, code }) {
  return db
    .prepare(
      `
        SELECT
          id,
          activity_id,
          code,
          valid_from,
          valid_to,
          status
        FROM activity_signin_qr
        WHERE activity_id = ?
          AND code = ?
      `
    )
    .get(activityId, code);
}

export function findSigninRecord(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT id, registration_id, status
        FROM activity_signin_record
        WHERE activity_id = ? AND user_id = ?
      `
    )
    .get(activityId, userId);
}

export function findLatestActivityFeedback(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT
          id,
          content,
          review_status,
          reject_reason,
          submitted_at,
          registration_id,
          signin_record_id,
          revision_no
        FROM activity_feedback
        WHERE activity_id = ?
          AND user_id = ?
          AND deleted_at IS NULL
        ORDER BY submitted_at DESC, id DESC
        LIMIT 1
      `
    )
    .get(activityId, userId);
}

export function findActivityFeedbackMedia(db, feedbackId) {
  return db
    .prepare(
      `
        SELECT
          afm.file_id,
          afm.media_type,
          afm.sort,
          fa.url
        FROM activity_feedback_media afm
        INNER JOIN file_asset fa
          ON fa.id = afm.file_id
        WHERE afm.feedback_id = ?
        ORDER BY afm.sort ASC, afm.id ASC
      `
    )
    .all(feedbackId);
}

export function findFileAssetsByIds(db, fileIds) {
  if (!fileIds.length) {
    return [];
  }

  const placeholders = fileIds.map(() => '?').join(', ');

  return db
    .prepare(
      `
        SELECT id, mime_type, file_size, status
        FROM file_asset
        WHERE id IN (${placeholders})
      `
    )
    .all(...fileIds);
}

export function findFeedbackPointsSummary(db, { userId, feedbackId }) {
  const grantRow = db
    .prepare(
      `
        SELECT COALESCE(SUM(points_delta), 0) AS total
        FROM member_points_ledger
        WHERE user_id = ?
          AND biz_type = 'activity_feedback_grant'
          AND biz_id = ?
      `
    )
    .get(userId, feedbackId);

  const reversalRow = db
    .prepare(
      `
        SELECT COALESCE(ABS(SUM(points_delta)), 0) AS total
        FROM member_points_ledger
        WHERE user_id = ?
          AND biz_type = 'activity_feedback_reversal'
          AND biz_id = ?
      `
    )
    .get(userId, feedbackId);

  return {
    pointsGrantAmount: grantRow.total,
    pointsReversalAmount: reversalRow.total
  };
}

export function createActivityRegistration(db, { activityId, userId }) {
  const result = db
    .prepare(
      `
        INSERT INTO activity_registration (
          activity_id,
          user_id,
          status
        ) VALUES (?, ?, 'registered')
      `
    )
    .run(activityId, userId);

  return {
    id: Number(result.lastInsertRowid),
    activityId,
    userId,
    status: 'registered'
  };
}

export function incrementActivityRegisteredCount(db, activityId) {
  db.prepare(
    `
      UPDATE activity
      SET
        registered_count = registered_count + 1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(activityId);
}

export function decrementActivityRegisteredCount(db, activityId) {
  db.prepare(
    `
      UPDATE activity
      SET
        registered_count = CASE
          WHEN registered_count > 0 THEN registered_count - 1
          ELSE 0
        END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(activityId);
}

export function findRegisterPointsRule(db, activityId) {
  const activityRule = db
    .prepare(
      `
        SELECT points
        FROM activity_points_rule
        WHERE activity_id = ?
          AND rule_code = 'activity_register'
          AND status = 'enabled'
      `
    )
    .get(activityId);

  if (activityRule) {
    return {
      ruleCode: 'activity_register',
      points: activityRule.points
    };
  }

  const defaultRule = db
    .prepare(
      `
        SELECT points
        FROM points_rule
        WHERE rule_code = 'activity_register'
          AND status = 'enabled'
      `
    )
    .get();

  if (!defaultRule) {
    return {
      ruleCode: 'activity_register',
      points: 0
    };
  }

  return {
    ruleCode: 'activity_register',
    points: defaultRule.points
  };
}

export function findPointsGrantRecord(db, { userId, ruleCode, bizType, bizId }) {
  return db
    .prepare(
      `
        SELECT id, points
        FROM member_points_grant_record
        WHERE user_id = ?
          AND rule_code = ?
          AND biz_type = ?
          AND biz_id = ?
        LIMIT 1
      `
    )
    .get(userId, ruleCode, bizType, bizId);
}

export function ensureMemberPointsAccount(db, userId) {
  db.prepare(
    `
      INSERT INTO member_points_account (user_id)
      VALUES (?)
      ON CONFLICT(user_id) DO NOTHING
    `
  ).run(userId);

  return db
    .prepare(
      `
        SELECT
          id,
          available_points,
          earned_points,
          spent_points,
          frozen_points,
          reversed_points
        FROM member_points_account
        WHERE user_id = ?
      `
    )
    .get(userId);
}

export function createPointsGrantRecord(
  db,
  { userId, ruleCode, bizType, bizId, points }
) {
  db.prepare(
    `
      INSERT INTO member_points_grant_record (
        user_id,
        rule_code,
        biz_type,
        biz_id,
        points
      ) VALUES (?, ?, ?, ?, ?)
    `
  ).run(userId, ruleCode, bizType, bizId, points);
}

export function createPointsLedgerEntry(
  db,
  { userId, bizType, bizId, pointsDelta, balanceAfter, remark }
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
        remark
      ) VALUES (?, 'earn', ?, ?, ?, ?, ?)
    `
  ).run(userId, bizType, bizId, pointsDelta, balanceAfter, remark);
}

export function updateMemberPointsAccount(
  db,
  { userId, availablePoints, earnedPoints }
) {
  db.prepare(
    `
      UPDATE member_points_account
      SET
        available_points = ?,
        earned_points = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `
  ).run(availablePoints, earnedPoints, userId);
}

export function createSigninRecord(
  db,
  { activityId, userId, registrationId, signinMethod }
) {
  const result = db
    .prepare(
      `
        INSERT INTO activity_signin_record (
          activity_id,
          user_id,
          registration_id,
          signin_method,
          status
        ) VALUES (?, ?, ?, ?, 'success')
      `
    )
    .run(activityId, userId, registrationId, signinMethod);

  return {
    id: Number(result.lastInsertRowid),
    activityId,
    userId,
    registrationId,
    signinMethod,
    status: 'success'
  };
}

export function updateRegistrationStatus(db, { registrationId, status }) {
  db.prepare(
    `
      UPDATE activity_registration
      SET
        status = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(status, registrationId);
}

export function cancelActivityRegistration(db, { registrationId }) {
  db.prepare(
    `
      UPDATE activity_registration
      SET
        status = 'cancelled',
        cancelled_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `
  ).run(registrationId);
}

export function reactivateActivityRegistration(db, { registrationId }) {
  db.prepare(
    `
      UPDATE activity_registration
      SET
        status = 'registered',
        registered_at = CURRENT_TIMESTAMP,
        cancelled_at = NULL,
        cancel_reason = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(registrationId);
}

export function findFeedbackPointsRule(db, activityId) {
  const activityRule = db
    .prepare(
      `
        SELECT points
        FROM activity_points_rule
        WHERE activity_id = ?
          AND rule_code = 'activity_feedback'
          AND status = 'enabled'
      `
    )
    .get(activityId);

  if (activityRule) {
    return {
      ruleCode: 'activity_feedback',
      points: activityRule.points
    };
  }

  const defaultRule = db
    .prepare(
      `
        SELECT points
        FROM points_rule
        WHERE rule_code = 'activity_feedback'
          AND status = 'enabled'
      `
    )
    .get();

  if (!defaultRule) {
    return {
      ruleCode: 'activity_feedback',
      points: 0
    };
  }

  return {
    ruleCode: 'activity_feedback',
    points: defaultRule.points
  };
}

export function createActivityFeedback(
  db,
  {
    activityId,
    userId,
    registrationId,
    signinRecordId,
    content,
    resubmitFromId = null,
    revisionNo = 1
  }
) {
  const result = db
    .prepare(
      `
        INSERT INTO activity_feedback (
          activity_id,
          user_id,
          registration_id,
          signin_record_id,
          content,
          review_status,
          visibility,
          publish_status,
          resubmit_from_id,
          revision_no
        ) VALUES (?, ?, ?, ?, ?, 'pending', 'admin_only', 'unpublished', ?, ?)
      `
    )
    .run(
      activityId,
      userId,
      registrationId,
      signinRecordId,
      content,
      resubmitFromId,
      revisionNo
    );

  return {
    id: Number(result.lastInsertRowid),
    activityId,
    userId,
    registrationId,
    signinRecordId,
    content,
    reviewStatus: 'pending',
    resubmitFromId,
    revisionNo
  };
}

export function createActivityFeedbackMedia(
  db,
  { feedbackId, imageFileIds, videoFileIds }
) {
  const insert = db.prepare(
    `
      INSERT INTO activity_feedback_media (
        feedback_id,
        file_id,
        media_type,
        sort
      ) VALUES (?, ?, ?, ?)
    `
  );

  let sort = 1;

  for (const fileId of imageFileIds) {
    insert.run(feedbackId, fileId, 'image', sort);
    sort += 1;
  }

  for (const fileId of videoFileIds) {
    insert.run(feedbackId, fileId, 'video', sort);
    sort += 1;
  }
}

export function findSigninPointsRule(db, activityId) {
  const activityRule = db
    .prepare(
      `
        SELECT points
        FROM activity_points_rule
        WHERE activity_id = ?
          AND rule_code = 'activity_signin'
          AND status = 'enabled'
      `
    )
    .get(activityId);

  if (activityRule) {
    return {
      ruleCode: 'activity_signin',
      points: activityRule.points
    };
  }

  const defaultRule = db
    .prepare(
      `
        SELECT points
        FROM points_rule
        WHERE rule_code = 'activity_signin'
          AND status = 'enabled'
      `
    )
    .get();

  if (!defaultRule) {
    return {
      ruleCode: 'activity_signin',
      points: 0
    };
  }

  return {
    ruleCode: 'activity_signin',
    points: defaultRule.points
  };
}
