export function findSystemConfig(db, configKey) {
  return db
    .prepare(
      `
        SELECT config_value
        FROM system_config
        WHERE config_key = ?
      `
    )
    .get(configKey);
}

export function findMemberPointsAccountSnapshot(db, userId) {
  return db
    .prepare(
      `
        SELECT
          available_points,
          spent_points
        FROM member_points_account
        WHERE user_id = ?
      `
    )
    .get(userId);
}

export function findRewards(db, { limit, offset }) {
  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM reward_item
      `
    )
    .get();

  const baseQuery = `
    SELECT
      ri.id,
      ri.name,
      ri.description,
      ri.level,
      ri.points_cost,
      ri.stock,
      ri.reserved_stock,
      ri.available_stock,
      ri.exchange_start_at,
      ri.exchange_end_at,
      ri.status,
      ri.sort,
      fa.url AS cover_url
    FROM reward_item ri
    LEFT JOIN file_asset fa
      ON fa.id = ri.cover_file_id
    ORDER BY ri.sort ASC, ri.id ASC
  `;
  const rows =
    limit == null
      ? db.prepare(baseQuery).all()
      : db
          .prepare(
            `
              ${baseQuery}
              LIMIT ?
              OFFSET ?
            `
          )
          .all(limit, offset ?? 0);

  return {
    total: totalRow.total,
    rows
  };
}

export function findRewardById(db, rewardId) {
  return db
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
          ri.exchange_start_at,
          ri.exchange_end_at,
          ri.status,
          ri.sort,
          fa.url AS cover_url
        FROM reward_item ri
        LEFT JOIN file_asset fa
          ON fa.id = ri.cover_file_id
        WHERE ri.id = ?
      `
    )
    .get(rewardId);
}

export function findRewardMedia(db, rewardId) {
  return db
    .prepare(
      `
        SELECT
          rim.file_id,
          fa.url,
          rim.sort
        FROM reward_item_media rim
        INNER JOIN file_asset fa
          ON fa.id = rim.file_id
        WHERE rim.reward_item_id = ?
        ORDER BY rim.sort ASC, rim.id ASC
      `
    )
    .all(rewardId);
}

export function countRewardRedemptions(db) {
  const row = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM reward_redemption
      `
    )
    .get();

  return row.total;
}

export function createRewardRedemption(
  db,
  {
    redeemNo,
    userId,
    rewardItemId,
    pointsCost,
    quantity,
    receiverName,
    receiverMobile,
    receiverProvince,
    receiverCity,
    receiverDistrict,
    receiverAddress,
    remark
  }
) {
  const result = db
    .prepare(
      `
        INSERT INTO reward_redemption (
          redeem_no,
          user_id,
          reward_item_id,
          points_cost,
          quantity,
          status,
          receiver_name,
          receiver_mobile,
          receiver_province,
          receiver_city,
          receiver_district,
          receiver_address,
          remark
        ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      redeemNo,
      userId,
      rewardItemId,
      pointsCost,
      quantity,
      receiverName,
      receiverMobile,
      receiverProvince,
      receiverCity,
      receiverDistrict,
      receiverAddress,
      remark ?? null
    );

  return {
    id: Number(result.lastInsertRowid),
    redeemNo
  };
}

export function createRewardRedemptionLog(db, { redemptionId, status, message }) {
  db.prepare(
    `
      INSERT INTO reward_redemption_log (
        redemption_id,
        status,
        message
      ) VALUES (?, ?, ?)
    `
  ).run(redemptionId, status, message);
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

export function updateRewardStockReservation(db, { rewardItemId, quantity }) {
  db.prepare(
    `
      UPDATE reward_item
      SET
        reserved_stock = reserved_stock + ?,
        available_stock = available_stock - ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(quantity, quantity, rewardItemId);
}

export function updateMemberPointsForRedemption(
  db,
  { userId, availablePoints, spentPoints }
) {
  db.prepare(
    `
      UPDATE member_points_account
      SET
        available_points = ?,
        spent_points = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `
  ).run(availablePoints, spentPoints, userId);
}

export function createRewardSpendLedgerEntry(
  db,
  { userId, redemptionId, pointsDelta, balanceAfter, remark }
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
      ) VALUES (?, 'spend', 'reward_redemption_spend', ?, ?, ?, ?)
    `
  ).run(userId, redemptionId, pointsDelta, balanceAfter, remark);
}

export function findMemberRewardRedemptions(
  db,
  { userId, status, limit, offset }
) {
  const whereClause = status
    ? 'WHERE rr.user_id = ? AND rr.status = ?'
    : 'WHERE rr.user_id = ?';
  const params = status ? [userId, status] : [userId];

  const totalRow = db
    .prepare(
      `
        SELECT COUNT(*) AS total
        FROM reward_redemption rr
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
          rr.points_cost,
          rr.status,
          rr.applied_at,
          ri.name AS reward_name,
          fa.url AS cover_url
        FROM reward_redemption rr
        INNER JOIN reward_item ri
          ON ri.id = rr.reward_item_id
        LEFT JOIN file_asset fa
          ON fa.id = ri.cover_file_id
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

export function findRewardRedemptionDetail(db, { redemptionId, userId }) {
  return db
    .prepare(
      `
        SELECT
          rr.id,
          rr.redeem_no,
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
          ri.name AS reward_name,
          ri.description AS reward_description,
          fa.url AS cover_url
        FROM reward_redemption rr
        INNER JOIN reward_item ri
          ON ri.id = rr.reward_item_id
        LEFT JOIN file_asset fa
          ON fa.id = ri.cover_file_id
        WHERE rr.id = ?
          AND rr.user_id = ?
      `
    )
    .get(redemptionId, userId);
}

export function findRewardRedemptionLogs(db, redemptionId) {
  return db
    .prepare(
      `
        SELECT
          status,
          message,
          created_at
        FROM reward_redemption_log
        WHERE redemption_id = ?
        ORDER BY created_at ASC, id ASC
      `
    )
    .all(redemptionId);
}

export function findRewardShipping(db, redemptionId) {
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
