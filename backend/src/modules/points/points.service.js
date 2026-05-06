import {
  findMemberPointsAccount,
  findMemberPointsLedger
} from './points.repository.js';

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

export function getMemberPointsAccount(db, userId) {
  const account = findMemberPointsAccount(db, userId);

  if (!account) {
    return {
      availablePoints: 0,
      frozenPoints: 0,
      earnedPoints: 0,
      spentPoints: 0,
      reversedPoints: 0
    };
  }

  return {
    availablePoints: account.available_points,
    frozenPoints: account.frozen_points,
    earnedPoints: account.earned_points,
    spentPoints: account.spent_points,
    reversedPoints: account.reversed_points
  };
}

export function getMemberPointsLedger(db, userId, query) {
  const pagination = parsePagination(query);
  const result = findMemberPointsLedger(db, {
    userId,
    bizType: query.bizType,
    limit: pagination.pageSize,
    offset: pagination.offset
  });

  return {
    items: result.rows.map((row) => ({
      ledgerId: row.id,
      changeType: row.change_type,
      bizType: row.biz_type,
      bizId: row.biz_id,
      pointsDelta: row.points_delta,
      balanceAfter: row.balance_after,
      remark: row.remark,
      createdAt: row.created_at
    })),
    page: pagination.page,
    pageSize: pagination.pageSize,
    total: result.total
  };
}
