import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createGetAdminActivityPointsRulesHandler,
  createGetAdminPointsLedgerHandler,
  createGetAdminPointsRulesHandler,
  createUpdateAdminActivityPointsRuleHandler,
  createUpdateAdminPointsRuleHandler
} from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin points handlers', () => {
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

  test('lists platform points rules', async () => {
    const handler = createGetAdminPointsRulesHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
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
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleCode: 'activity_register',
          ruleName: '活动报名积分',
          points: 5,
          dailyLimit: 1,
          status: 'enabled'
        }),
        expect.objectContaining({
          ruleCode: 'activity_feedback',
          ruleName: '活动反馈积分',
          points: 15,
          dailyLimit: 1,
          status: 'enabled'
        })
      ])
    );
  });

  test('updates platform points rule', async () => {
    const handler = createUpdateAdminPointsRuleHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        ruleCode: 'activity_feedback'
      },
      body: {
        points: 20,
        dailyLimit: 2,
        status: 'enabled',
        effectiveFrom: '2026-04-01 00:00:00',
        effectiveTo: null
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const rule = db
      .prepare(
        `
          SELECT points, daily_limit, status, effective_from, effective_to
          FROM points_rule
          WHERE rule_code = 'activity_feedback'
        `
      )
      .get();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'points_rule'
            AND biz_id = 'activity_feedback'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      ruleCode: 'activity_feedback',
      points: 20,
      dailyLimit: 2,
      status: 'enabled'
    });
    expect(rule).toMatchObject({
      points: 20,
      daily_limit: 2,
      status: 'enabled',
      effective_from: '2026-04-01 00:00:00',
      effective_to: null
    });
    expect(operationLog).toMatchObject({
      module: 'points_rule',
      biz_id: 'activity_feedback',
      action: 'update',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"points":20');
  });

  test('lists activity points rules with default and override points', async () => {
    db.prepare(
      `
        INSERT INTO activity_points_rule (activity_id, rule_code, points, status)
        VALUES (1, 'activity_signin', 20, 'enabled')
      `
    ).run();

    const handler = createGetAdminActivityPointsRulesHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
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
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleCode: 'activity_register',
          defaultPoints: 5,
          overridePoints: null
        }),
        expect.objectContaining({
          ruleCode: 'activity_signin',
          defaultPoints: 10,
          overridePoints: 20,
          status: 'enabled'
        })
      ])
    );
  });

  test('upserts activity points override rule', async () => {
    const handler = createUpdateAdminActivityPointsRuleHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1',
        ruleCode: 'activity_signin'
      },
      body: {
        points: 18,
        status: 'enabled'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const overrideRule = db
      .prepare(
        `
          SELECT activity_id, rule_code, points, status
          FROM activity_points_rule
          WHERE activity_id = 1
            AND rule_code = 'activity_signin'
        `
      )
      .get();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'activity_points_rule'
            AND biz_id = '1:activity_signin'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      activityId: 1,
      ruleCode: 'activity_signin',
      points: 18,
      status: 'enabled'
    });
    expect(overrideRule).toMatchObject({
      activity_id: 1,
      rule_code: 'activity_signin',
      points: 18,
      status: 'enabled'
    });
    expect(operationLog).toMatchObject({
      module: 'activity_points_rule',
      biz_id: '1:activity_signin',
      action: 'update',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"activityId":1');
  });

  test('lists points ledger filtered by user and business type', async () => {
    const handler = createGetAdminPointsLedgerHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
        userId: '3',
        bizType: 'activity_feedback_reversal',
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
    expect(response.body.items[0]).toMatchObject({
      userId: 3,
      userName: '李四',
      bizType: 'activity_feedback_reversal',
      changeType: 'reverse',
      pointsDelta: -15,
      balanceAfter: 15,
      activityId: 1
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
