import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createListAdminOperationLogsHandler } from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin operation log handlers', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createSeededTestDatabase();
    env = {
      nodeEnv: 'test',
      serviceName: 'union-management-backend'
    };

    db.prepare(
      `
        INSERT INTO operation_log (
          module,
          biz_id,
          action,
          operator_id,
          detail,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `
    ).run(
      'activity',
      '1',
      'update',
      1,
      JSON.stringify({
        title: '春季健步走活动',
        status: 'published',
        signupStatus: 'open',
        changedFields: ['title', 'capacity']
      }),
      '2026-03-31 09:00:00'
    );

    db.prepare(
      `
        INSERT INTO operation_log (
          module,
          biz_id,
          action,
          operator_id,
          detail,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `
    ).run(
      'reward_redemption',
      '2',
      'reject',
      1,
      JSON.stringify({
        status: 'rejected',
        reason: '库存不足',
        rewardItemId: 2,
        userId: 4,
        pointsCost: 100
      }),
      '2026-03-31 10:00:00'
    );
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('lists admin operation logs and parses detail into object', async () => {
    const handler = createListAdminOperationLogsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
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
    expect(response.body.total).toBeGreaterThanOrEqual(2);
    expect(response.body.items[0]).toMatchObject({
      module: 'reward_redemption',
      bizId: '2',
      action: 'reject',
      operatorId: 1,
      operatorName: '系统管理员',
      detail: {
        status: 'rejected',
        reason: '库存不足',
        rewardItemId: 2,
        userId: 4,
        pointsCost: 100
      },
      createdAt: '2026-03-31 10:00:00'
    });
  });

  test('filters admin operation logs by module action operator and time range', async () => {
    const handler = createListAdminOperationLogsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
        module: 'activity',
        action: 'update',
        operatorId: '1',
        dateFrom: '2026-03-31 08:30:00',
        dateTo: '2026-03-31 09:30:00',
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
      expect.objectContaining({
        module: 'activity',
        bizId: '1',
        action: 'update',
        operatorId: 1,
        operatorName: '系统管理员',
        detail: {
          title: '春季健步走活动',
          status: 'published',
          signupStatus: 'open',
          changedFields: ['title', 'capacity']
        }
      })
    ]);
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
