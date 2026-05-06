import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createCreateRewardRedemptionHandler,
  createGetRewardDetailHandler,
  createGetRewardRedemptionDetailHandler,
  createListRewardRedemptionsHandler,
  createListRewardsHandler
} from '../src/modules/rewards/rewards.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('member rewards handlers', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createSeededTestDatabase();
    env = {
      nodeEnv: 'test',
      serviceName: 'union-management-backend',
      now: '2026-12-15T10:00:00+08:00'
    };

    db.prepare(
      `
        UPDATE system_config
        SET config_value = 'true'
        WHERE config_key = 'points_exchange_enabled'
      `
    ).run();
    db.prepare(
      `
        UPDATE member_points_account
        SET available_points = 60,
            earned_points = 80
        WHERE user_id = 2
      `
    ).run();
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('lists rewards with exchange status for the current member', async () => {
    const handler = createListRewardsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        status: 'exchangeable'
      },
      user: {
        id: 2
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items[0]).toMatchObject({
      rewardId: 1,
      name: '工会保温杯',
      pointsCost: 20,
      availableStock: 49,
      exchangeStatus: 'exchangeable'
    });
  });

  test('filters rewards before pagination when exchange status is provided', async () => {
    db.prepare(
      `
        UPDATE reward_item
        SET status = 'disabled',
            sort = 1
        WHERE id = 1
      `
    ).run();
    db.prepare(
      `
        UPDATE reward_item
        SET status = 'enabled',
            points_cost = 10,
            available_stock = 5,
            exchange_start_at = '2026-12-01 00:00:00',
            exchange_end_at = '2026-12-31 23:59:59',
            sort = 2
        WHERE id = 2
      `
    ).run();
    db.prepare(
      `
        UPDATE reward_item
        SET status = 'disabled'
        WHERE id != 2
      `
    ).run();

    const handler = createListRewardsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        page: '1',
        pageSize: '1',
        status: 'exchangeable'
      },
      user: {
        id: 2
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.items).toEqual([
      expect.objectContaining({
        rewardId: 2,
        exchangeStatus: 'exchangeable',
        pointsCost: 10
      })
    ]);
  });

  test('returns reward detail with canRedeem when the member has enough points', async () => {
    const handler = createGetRewardDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        rewardId: '1'
      },
      user: {
        id: 2
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      rewardId: 1,
      name: '工会保温杯',
      pointsCost: 20,
      availableStock: 49,
      canRedeem: true,
      redeemDisabledReason: null
    });
  });

  test('creates a reward redemption and deducts points and stock in the same transaction', async () => {
    const handler = createCreateRewardRedemptionHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      body: {
        rewardItemId: 1,
        quantity: 1,
        receiverName: '张三',
        receiverMobile: '13900000002',
        receiverProvince: '上海市',
        receiverCity: '上海市',
        receiverDistrict: '浦东新区',
        receiverAddress: '世纪大道100号',
        remark: '工作日收件'
      },
      user: {
        id: 2
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      userId: 2,
      rewardItemId: 1,
      status: 'pending',
      pointsCost: 20
    });
    expect(response.body.redeemNo).toMatch(/^RD/);

    const redemption = db
      .prepare(
        `
          SELECT id, status, points_cost
          FROM reward_redemption
          WHERE redeem_no = ?
        `
      )
      .get(response.body.redeemNo);
    const account = db
      .prepare(
        `
          SELECT available_points, spent_points
          FROM member_points_account
          WHERE user_id = 2
        `
      )
      .get();
    const rewardItem = db
      .prepare(
        `
          SELECT reserved_stock, available_stock
          FROM reward_item
          WHERE id = 1
        `
      )
      .get();
    const ledger = db
      .prepare(
        `
          SELECT change_type, biz_type, biz_id, points_delta, balance_after
          FROM member_points_ledger
          WHERE user_id = 2
            AND biz_type = 'reward_redemption_spend'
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

    expect(redemption).toMatchObject({
      status: 'pending',
      points_cost: 20
    });
    expect(account).toMatchObject({
      available_points: 40,
      spent_points: 40
    });
    expect(rewardItem).toMatchObject({
      reserved_stock: 2,
      available_stock: 48
    });
    expect(ledger).toMatchObject({
      change_type: 'spend',
      biz_type: 'reward_redemption_spend',
      biz_id: redemption.id,
      points_delta: -20,
      balance_after: 40
    });
    expect(inventoryLog).toMatchObject({
      change_type: 'reserve',
      quantity_delta: 1,
      biz_type: 'reward_redemption',
      biz_id: redemption.id
    });
  });

  test('lists member reward redemptions filtered by status', async () => {
    const handler = createListRewardRedemptionsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        status: 'shipped'
      },
      user: {
        id: 4
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.items).toEqual([
      {
        redemptionId: 3,
        redeemNo: 'RD202603310003',
        rewardName: '蓝牙耳机',
        coverUrl: '/uploads/reward/earphone.jpg',
        pointsCost: 40,
        status: 'shipped',
        statusText: '已发货',
        appliedAt: '2026-03-29 11:00:00'
      }
    ]);
  });

  test('returns reward redemption detail with shipping and logs', async () => {
    const handler = createGetRewardRedemptionDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        id: '3'
      },
      user: {
        id: 4
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      redemptionId: 3,
      redeemNo: 'RD202603310003',
      status: 'shipped',
      reward: {
        rewardId: 3,
        name: '蓝牙耳机',
        coverUrl: '/uploads/reward/earphone.jpg'
      },
      shipping: {
        company: '顺丰',
        trackingNo: 'SF1234567890',
        status: 'shipped'
      }
    });
    expect(response.body.logs).toEqual([
      {
        status: 'pending',
        message: '兑换申请已提交。',
        createdAt: '2026-03-29 11:00:00'
      },
      {
        status: 'approved',
        message: '兑换申请审核通过。',
        createdAt: '2026-03-29 12:00:00'
      },
      {
        status: 'shipped',
        message: '奖品已发货。',
        createdAt: '2026-03-30 09:00:00'
      }
    ]);
  });
});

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
