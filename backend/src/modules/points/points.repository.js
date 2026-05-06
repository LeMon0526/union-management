export function findMemberPointsAccount(db, userId) {
  return db
    .prepare(
      `
        SELECT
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

export function findMemberPointsLedger(db, { userId, bizType, limit, offset }) {
  const whereClause = bizType
    ? 'WHERE user_id = ? AND biz_type = ?'
    : 'WHERE user_id = ?';
  const params = bizType ? [userId, bizType] : [userId];

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM member_points_ledger
        ${whereClause}
      `
    )
    .get(...params);

  const rows = db
    .prepare(
      `
        SELECT
          id,
          change_type,
          biz_type,
          biz_id,
          points_delta,
          balance_after,
          remark,
          created_at
        FROM member_points_ledger
        ${whereClause}
        ORDER BY created_at DESC, id DESC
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
