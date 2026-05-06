import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createCreateAdminRewardHandler,
  createGetAdminRewardDetailHandler,
  createListAdminRewardsHandler,
  createUpdateAdminRewardHandler
} from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin rewards handlers', () => {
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

  test('lists rewards filtered by status', async () => {
    const handler = createListAdminRewardsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
        status: 'enabled',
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
    expect(response.body.total).toBe(3);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rewardId: 1,
          name: '工会保温杯',
          level: 'basic',
          pointsCost: 20,
          stock: 50,
          reservedStock: 1,
          availableStock: 49,
          status: 'enabled'
        })
      ])
    );
  });

  test('creates reward with initialized stock and gallery media', async () => {
    const handler = createCreateAdminRewardHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      body: {
        name: '工会运动毛巾',
        description: '适合活动纪念兑换。',
        level: 'basic',
        pointsCost: 15,
        stock: 80,
        coverFileId: 8,
        galleryFileIds: [9, 10],
        exchangeStartAt: '2026-12-01 00:00:00',
        exchangeEndAt: '2026-12-31 23:59:59',
        status: 'enabled',
        sort: 4
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const reward = db
      .prepare(
        `
          SELECT
            name,
            points_cost,
            stock,
            reserved_stock,
            available_stock,
            cover_file_id,
            status,
            sort
          FROM reward_item
          WHERE id = ?
        `
      )
      .get(response.body.rewardId);
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, sort
          FROM reward_item_media
          WHERE reward_item_id = ?
          ORDER BY sort ASC, id ASC
        `
      )
      .all(response.body.rewardId);
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'reward'
            AND biz_id = ?
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get(String(response.body.rewardId));

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      name: '工会运动毛巾',
      pointsCost: 15,
      stock: 80,
      reservedStock: 0,
      availableStock: 80,
      status: 'enabled'
    });
    expect(reward).toMatchObject({
      name: '工会运动毛巾',
      points_cost: 15,
      stock: 80,
      reserved_stock: 0,
      available_stock: 80,
      cover_file_id: 8,
      status: 'enabled',
      sort: 4
    });
    expect(mediaRows).toEqual([
      {
        file_id: 9,
        sort: 1
      },
      {
        file_id: 10,
        sort: 2
      }
    ]);
    expect(operationLog).toMatchObject({
      module: 'reward',
      biz_id: String(response.body.rewardId),
      action: 'create',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"pointsCost":15');
  });

  test('gets reward detail with gallery file ids for edit form prefill', async () => {
    db.prepare(
      `
        INSERT INTO reward_item_media (reward_item_id, file_id, sort)
        VALUES (1, 9, 1), (1, 10, 2)
      `
    ).run();

    const handler = createGetAdminRewardDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        rewardId: '1'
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
      rewardId: 1,
      name: '工会保温杯',
      pointsCost: 20,
      coverFileId: 8,
      galleryFileIds: [9, 10],
      status: 'enabled'
    });
  });

  test('updates reward fields and replaces gallery media without changing points cost', async () => {
    db.prepare(
      `
        INSERT INTO reward_item_media (reward_item_id, file_id, sort)
        VALUES (1, 9, 1)
      `
    ).run();

    const handler = createUpdateAdminRewardHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        rewardId: '1'
      },
      body: {
        name: '工会保温杯升级版',
        description: '年度积分兑换奖品，升级款。',
        level: 'standard',
        stock: 60,
        coverFileId: 9,
        galleryFileIds: [8],
        exchangeStartAt: '2026-12-05 00:00:00',
        exchangeEndAt: '2026-12-31 23:59:59',
        status: 'disabled',
        sort: 6
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const reward = db
      .prepare(
        `
          SELECT
            name,
            description,
            level,
            points_cost,
            stock,
            reserved_stock,
            available_stock,
            cover_file_id,
            status,
            sort
          FROM reward_item
          WHERE id = 1
        `
      )
      .get();
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, sort
          FROM reward_item_media
          WHERE reward_item_id = 1
          ORDER BY sort ASC, id ASC
        `
      )
      .all();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'reward'
            AND biz_id = 1
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      rewardId: 1,
      name: '工会保温杯升级版',
      pointsCost: 20,
      stock: 60,
      reservedStock: 1,
      availableStock: 59,
      status: 'disabled'
    });
    expect(reward).toMatchObject({
      name: '工会保温杯升级版',
      description: '年度积分兑换奖品，升级款。',
      level: 'standard',
      points_cost: 20,
      stock: 60,
      reserved_stock: 1,
      available_stock: 59,
      cover_file_id: 9,
      status: 'disabled',
      sort: 6
    });
    expect(mediaRows).toEqual([
      {
        file_id: 8,
        sort: 1
      }
    ]);
    expect(operationLog).toMatchObject({
      module: 'reward',
      biz_id: '1',
      action: 'update',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"name":"工会保温杯升级版"');
  });

  test('rejects changing points cost on reward update', async () => {
    const handler = createUpdateAdminRewardHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        rewardId: '1'
      },
      body: {
        name: '工会保温杯',
        description: '日常通勤保温杯。',
        level: 'basic',
        pointsCost: 30,
        stock: 50,
        coverFileId: 8,
        galleryFileIds: [],
        exchangeStartAt: '2026-12-01 00:00:00',
        exchangeEndAt: '2026-12-31 23:59:59',
        status: 'enabled',
        sort: 1
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 409,
      message: 'Reward points cost cannot be changed after creation'
    });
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
