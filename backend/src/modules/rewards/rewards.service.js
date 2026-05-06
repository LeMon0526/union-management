import {
  countRewardRedemptions,
  createRewardInventoryLog,
  createRewardRedemption,
  createRewardRedemptionLog,
  createRewardSpendLedgerEntry,
  findMemberRewardRedemptions,
  findMemberPointsAccountSnapshot,
  findRewardById,
  findRewardRedemptionDetail,
  findRewardRedemptionLogs,
  findRewardMedia,
  findRewardShipping,
  findRewards,
  findSystemConfig,
  updateMemberPointsForRedemption,
  updateRewardStockReservation
} from './rewards.repository.js';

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

function resolveNow(now = new Date()) {
  return now instanceof Date ? now : new Date(now);
}

function getExchangeStatus(reward, availablePoints, exchangeEnabled, now) {
  const resolvedNow = resolveNow(now);
  const startAt = new Date(reward.exchange_start_at);
  const endAt = new Date(reward.exchange_end_at);

  if (reward.status !== 'enabled' || !exchangeEnabled || resolvedNow < startAt) {
    return {
      code: 'not_started',
      text: '未开放兑换'
    };
  }

  if (resolvedNow > endAt) {
    return {
      code: 'ended',
      text: '兑换已结束'
    };
  }

  if (reward.available_stock < 1) {
    return {
      code: 'out_of_stock',
      text: '库存不足'
    };
  }

  if (availablePoints < reward.points_cost) {
    return {
      code: 'insufficient_points',
      text: '积分不足'
    };
  }

  return {
    code: 'exchangeable',
    text: '可兑换'
  };
}

function matchesRewardStatusFilter(item, status) {
  if (!status) {
    return true;
  }

  return item.exchangeStatus === status;
}

function getRewardRedemptionStatusText(status) {
  const mapping = {
    pending: '待处理',
    approved: '已通过',
    shipped: '已发货',
    completed: '已完成',
    rejected: '已驳回',
    cancelled: '已取消'
  };

  return mapping[status] ?? status;
}

function formatRewardListItem(reward, availablePoints, exchangeEnabled, now) {
  const exchangeStatus = getExchangeStatus(
    reward,
    availablePoints,
    exchangeEnabled,
    now
  );

  return {
    rewardId: reward.id,
    name: reward.name,
    coverUrl: reward.cover_url,
    pointsCost: reward.points_cost,
    availableStock: reward.available_stock,
    exchangeStatus: exchangeStatus.code,
    exchangeStatusText: exchangeStatus.text
  };
}

export function listRewards(db, userId, query, options = {}) {
  const pagination = parsePagination(query);
  const account = findMemberPointsAccountSnapshot(db, userId) ?? {
    available_points: 0
  };
  const exchangeEnabled =
    findSystemConfig(db, 'points_exchange_enabled')?.config_value === 'true';
  const result = findRewards(db, {});
  const filteredItems = result.rows
    .map((reward) =>
      formatRewardListItem(
        reward,
        account.available_points,
        exchangeEnabled,
        options.now
      )
    )
    .filter((item) => matchesRewardStatusFilter(item, query.status));
  const items = filteredItems.slice(pagination.offset, pagination.offset + pagination.pageSize);

  return {
    items,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: filteredItems.length
  };
}

export function getRewardDetail(db, userId, rewardId, options = {}) {
  const numericRewardId = Number.parseInt(rewardId, 10);
  const reward = findRewardById(db, numericRewardId);

  if (!reward) {
    const error = new Error('Reward not found');
    error.statusCode = 404;
    throw error;
  }

  const account = findMemberPointsAccountSnapshot(db, userId) ?? {
    available_points: 0
  };
  const exchangeEnabled =
    findSystemConfig(db, 'points_exchange_enabled')?.config_value === 'true';
  const exchangeStatus = getExchangeStatus(
    reward,
    account.available_points,
    exchangeEnabled,
    options.now
  );
  const media = findRewardMedia(db, numericRewardId).map((item) => ({
    fileId: item.file_id,
    url: item.url
  }));

  return {
    rewardId: reward.id,
    name: reward.name,
    description: reward.description,
    level: reward.level,
    coverUrl: reward.cover_url,
    media,
    pointsCost: reward.points_cost,
    stock: reward.stock,
    reservedStock: reward.reserved_stock,
    availableStock: reward.available_stock,
    exchangeStartAt: reward.exchange_start_at,
    exchangeEndAt: reward.exchange_end_at,
    canRedeem: exchangeStatus.code === 'exchangeable',
    redeemDisabledReason:
      exchangeStatus.code === 'exchangeable' ? null : exchangeStatus.text
  };
}

function generateRedeemNo(db, now) {
  const resolvedNow = resolveNow(now);
  const timestamp = resolvedNow
    .toISOString()
    .replace(/[-:TZ.]/g, '')
    .slice(0, 14);
  const sequence = String(countRewardRedemptions(db) + 1).padStart(4, '0');

  return `RD${timestamp}${sequence}`;
}

export function createRewardRedemptionRequest(db, userId, body, options = {}) {
  const rewardItemId = Number.parseInt(String(body?.rewardItemId ?? ''), 10);
  const quantity = Number.parseInt(String(body?.quantity ?? '1'), 10);
  const reward = findRewardById(db, rewardItemId);

  if (!reward) {
    const error = new Error('Reward not found');
    error.statusCode = 404;
    throw error;
  }

  if (Number.isNaN(quantity) || quantity < 1) {
    const error = new Error('Reward quantity is invalid');
    error.statusCode = 400;
    throw error;
  }

  const account = findMemberPointsAccountSnapshot(db, userId) ?? {
    available_points: 0,
    spent_points: 0
  };
  const exchangeEnabled =
    findSystemConfig(db, 'points_exchange_enabled')?.config_value === 'true';
  const exchangeStatus = getExchangeStatus(
    reward,
    account.available_points,
    exchangeEnabled,
    options.now
  );

  if (exchangeStatus.code !== 'exchangeable') {
    const error = new Error(exchangeStatus.text);
    error.statusCode = 400;
    throw error;
  }

  const totalPointsCost = reward.points_cost * quantity;

  if (reward.available_stock < quantity) {
    const error = new Error('Reward stock is insufficient');
    error.statusCode = 400;
    throw error;
  }

  if (account.available_points < totalPointsCost) {
    const error = new Error('Member points are insufficient');
    error.statusCode = 400;
    throw error;
  }

  const transaction = db.transaction(() => {
    const redeemNo = generateRedeemNo(db, options.now);
    const redemption = createRewardRedemption(db, {
      redeemNo,
      userId,
      rewardItemId: reward.id,
      pointsCost: totalPointsCost,
      quantity,
      receiverName: body.receiverName,
      receiverMobile: body.receiverMobile,
      receiverProvince: body.receiverProvince,
      receiverCity: body.receiverCity,
      receiverDistrict: body.receiverDistrict,
      receiverAddress: body.receiverAddress,
      remark: body.remark
    });

    updateRewardStockReservation(db, {
      rewardItemId: reward.id,
      quantity
    });

    createRewardInventoryLog(db, {
      rewardItemId: reward.id,
      changeType: 'reserve',
      quantityDelta: quantity,
      bizType: 'reward_redemption',
      bizId: redemption.id
    });

    const availablePoints = account.available_points - totalPointsCost;
    const spentPoints = account.spent_points + totalPointsCost;

    updateMemberPointsForRedemption(db, {
      userId,
      availablePoints,
      spentPoints
    });

    createRewardSpendLedgerEntry(db, {
      userId,
      redemptionId: redemption.id,
      pointsDelta: -totalPointsCost,
      balanceAfter: availablePoints,
      remark: `兑换${reward.name}扣减积分`
    });

    createRewardRedemptionLog(db, {
      redemptionId: redemption.id,
      status: 'pending',
      message: '兑换申请已提交，等待管理员处理。'
    });

    return {
      redemptionId: redemption.id,
      redeemNo,
      userId,
      rewardItemId: reward.id,
      status: 'pending',
      pointsCost: totalPointsCost
    };
  });

  return transaction();
}

export function listRewardRedemptions(db, userId, query) {
  const pagination = parsePagination(query);
  const result = findMemberRewardRedemptions(db, {
    userId,
    status: query.status,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map((row) => ({
      redemptionId: row.id,
      redeemNo: row.redeem_no,
      rewardName: row.reward_name,
      coverUrl: row.cover_url,
      pointsCost: row.points_cost,
      status: row.status,
      statusText: getRewardRedemptionStatusText(row.status),
      appliedAt: row.applied_at
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}

export function getRewardRedemptionDetail(db, userId, redemptionId) {
  const numericRedemptionId = Number.parseInt(redemptionId, 10);
  const detail = findRewardRedemptionDetail(db, {
    redemptionId: numericRedemptionId,
    userId
  });

  if (!detail) {
    const error = new Error('Reward redemption not found');
    error.statusCode = 404;
    throw error;
  }

  const logs = findRewardRedemptionLogs(db, numericRedemptionId).map((item) => ({
    status: item.status,
    message: item.message,
    createdAt: item.created_at
  }));
  const shipping = findRewardShipping(db, numericRedemptionId);

  return {
    redemptionId: detail.id,
    redeemNo: detail.redeem_no,
    status: detail.status,
    statusText: getRewardRedemptionStatusText(detail.status),
    pointsCost: detail.points_cost,
    quantity: detail.quantity,
    appliedAt: detail.applied_at,
    approvedAt: detail.approved_at,
    shippedAt: detail.shipped_at,
    completedAt: detail.completed_at,
    rejectedAt: detail.rejected_at,
    rejectionReason: detail.rejection_reason,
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
    shipping: shipping
      ? {
          company: shipping.company,
          trackingNo: shipping.tracking_no,
          shippedAt: shipping.shipped_at,
          confirmedAt: shipping.confirmed_at,
          status: shipping.status
        }
      : null,
    logs
  };
}
