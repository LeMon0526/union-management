import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createApproveRewardRedemptionHandler,
  createGetAdminRewardRedemptionDetailHandler,
  createListAdminRewardRedemptionsHandler,
  createRejectRewardRedemptionHandler,
  createShipRewardRedemptionHandler
} from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin reward redemption handlers', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createSeededTestDatabase();
    env = {
      nodeEnv: 'test',
      serviceName: 'union-management-backend'
    };
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('lists reward redemptions filtered by status', async () => {
    const handler = createListAdminRewardRedemptionsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
        status: 'pending',
        page: '1',
        pageSize: '10'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.items).toEqual([
      {
        redemptionId: 1,
        redeemNo: 'RD202603310001',
        userId: 2,
        userName: '张三',
        rewardItemId: 1,
        rewardName: '工会保温杯',
        pointsCost: 20,
        quantity: 1,
        status: 'pending',
        appliedAt: '2026-03-31 10:20:00'
      }
    ]);
  });

  test('returns admin reward redemption detail with logs and points records', async () => {
    const handler = createGetAdminRewardRedemptionDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        id: '2'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      redemptionId: 2,
      redeemNo: 'RD202603310002',
      status: 'rejected',
      rejectReason: '库存盘点异常，兑换申请驳回。',
      member: {
        userId: 3,
        name: '李四'
      },
      reward: {
        rewardId: 2,
        name: '工会双肩包'
      },
      pointsSpendRecord: {
        points: 30,
        balanceAfter: 0
      },
      pointsRefundRecord: {
        points: 30,
        createdBy: 1
      }
    });
    expect(response.body.statusLogs).toEqual([
      {
        status: 'pending',
        message: '兑换申请已提交。',
        operatorId: null,
        createdAt: '2026-03-30 15:00:00'
      },
      {
        status: 'rejected',
        message: '库存盘点异常，兑换申请驳回。',
        operatorId: 1,
        createdAt: '2026-03-30 16:00:00'
      }
    ]);
  });

  test('approves pending redemption and writes audit log', async () => {
    const handler = createApproveRewardRedemptionHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        id: '1'
      },
      body: {},
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const redemption = db
      .prepare(
        `
          SELECT status, approved_at
          FROM reward_redemption
          WHERE id = 1
        `
      )
      .get();
    const log = db
      .prepare(
        `
          SELECT status, message, operator_id
          FROM reward_redemption_log
          WHERE redemption_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'reward_redemption'
            AND biz_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      redemptionId: 1,
      status: 'approved'
    });
    expect(redemption.status).toBe('approved');
    expect(redemption.approved_at).not.toBeNull();
    expect(log).toMatchObject({
      status: 'approved',
      message: '兑换申请审核通过。',
      operator_id: 1
    });
    expect(operationLog).toMatchObject({
      module: 'reward_redemption',
      biz_id: '1',
      action: 'approve',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"status":"approved"');
  });

  test('ships approved redemption and converts reserved stock to deducted stock', async () => {
    const handler = createShipRewardRedemptionHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        id: '1'
      },
      body: {
        company: '顺丰',
        trackingNo: 'SF999888777'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    db.prepare(
      `
        UPDATE reward_redemption
        SET status = 'approved',
            approved_at = '2026-03-31 11:00:00'
        WHERE id = 1
      `
    ).run();
    db.prepare(
      `
        INSERT INTO reward_redemption_log (redemption_id, status, message, operator_id, created_at)
        VALUES (1, 'approved', '兑换申请审核通过。', 1, '2026-03-31 11:00:00')
      `
    ).run();

    await handler(request, response, next);

    const redemption = db
      .prepare(
        `
          SELECT status, shipped_at
          FROM reward_redemption
          WHERE id = 1
        `
      )
      .get();
    const shipping = db
      .prepare(
        `
          SELECT company, tracking_no, status
          FROM reward_shipping
          WHERE redemption_id = 1
        `
      )
      .get();
    const reward = db
      .prepare(
        `
          SELECT stock, reserved_stock, available_stock
          FROM reward_item
          WHERE id = 1
        `
      )
      .get();
    const inventoryLog = db
      .prepare(
        `
          SELECT change_type, quantity_delta, biz_type, biz_id
          FROM reward_inventory_log
          WHERE reward_item_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'reward_redemption'
            AND biz_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      redemptionId: 1,
      status: 'shipped'
    });
    expect(redemption.status).toBe('shipped');
    expect(redemption.shipped_at).not.toBeNull();
    expect(shipping).toMatchObject({
      company: '顺丰',
      tracking_no: 'SF999888777',
      status: 'shipped'
    });
    expect(reward).toMatchObject({
      stock: 49,
      reserved_stock: 0,
      available_stock: 49
    });
    expect(inventoryLog).toMatchObject({
      change_type: 'deduct',
      quantity_delta: 1,
      biz_type: 'reward_shipping',
      biz_id: 1
    });
    expect(operationLog).toMatchObject({
      module: 'reward_redemption',
      biz_id: '1',
      action: 'ship',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"trackingNo":"SF999888777"');
  });

  test('rejects pending redemption and refunds points and stock in the same transaction', async () => {
    const handler = createRejectRewardRedemptionHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        id: '1'
      },
      body: {
        reason: '库存异常，兑换申请驳回。'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const redemption = db
      .prepare(
        `
          SELECT status, rejected_at, rejection_reason
          FROM reward_redemption
          WHERE id = 1
        `
      )
      .get();
    const account = db
      .prepare(
        `
          SELECT available_points, spent_points
          FROM member_points_account
          WHERE user_id = 2
        `
      )
      .get();
    const reward = db
      .prepare(
        `
          SELECT reserved_stock, available_stock
          FROM reward_item
          WHERE id = 1
        `
      )
      .get();
    const refundLedger = db
      .prepare(
        `
          SELECT change_type, biz_type, biz_id, points_delta, balance_after, created_by
          FROM member_points_ledger
          WHERE user_id = 2
            AND biz_type = 'reward_redemption_refund'
            AND biz_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const inventoryLog = db
      .prepare(
        `
          SELECT change_type, quantity_delta, biz_type, biz_id
          FROM reward_inventory_log
          WHERE reward_item_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'reward_redemption'
            AND biz_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      redemptionId: 1,
      status: 'rejected',
      pointsRefunded: 20
    });
    expect(redemption).toMatchObject({
      status: 'rejected',
      rejection_reason: '库存异常，兑换申请驳回。'
    });
    expect(redemption.rejected_at).not.toBeNull();
    expect(account).toMatchObject({
      available_points: 30,
      spent_points: 0
    });
    expect(reward).toMatchObject({
      reserved_stock: 0,
      available_stock: 50
    });
    expect(refundLedger).toMatchObject({
      change_type: 'refund',
      biz_type: 'reward_redemption_refund',
      biz_id: 1,
      points_delta: 20,
      balance_after: 30,
      created_by: 1
    });
    expect(inventoryLog).toMatchObject({
      change_type: 'release',
      quantity_delta: 1,
      biz_type: 'reward_redemption',
      biz_id: 1
    });
    expect(operationLog).toMatchObject({
      module: 'reward_redemption',
      biz_id: '1',
      action: 'reject',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"pointsRefunded":20');
  });
});

function createAdminRequest(overrides = {}) {
  return {
    params: {},
    query: {},
    body: {},
    user: {
      id: 1,
      role: 'admin'
    },
    app: {
      locals: {}
    },
    ...overrides
  };
}

function createMockResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}
