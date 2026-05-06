import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createGetMemberPointsAccountHandler,
  createGetMemberPointsLedgerHandler
} from '../src/modules/points/points.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('member points handlers', () => {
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

  test('returns member points account summary', async () => {
    const handler = createGetMemberPointsAccountHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      user: {
        id: 3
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
    expect(response.body).toEqual({
      availablePoints: 15,
      frozenPoints: 0,
      earnedPoints: 35,
      spentPoints: 0,
      reversedPoints: 20
    });
  });

  test('returns filtered member points ledger in reverse chronological order', async () => {
    const handler = createGetMemberPointsLedgerHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        bizType: 'activity_feedback_grant',
        page: '1',
        pageSize: '10'
      },
      user: {
        id: 3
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
    expect(response.body.total).toBe(2);
    expect(response.body.items).toEqual([
      {
        ledgerId: 9,
        changeType: 'earn',
        bizType: 'activity_feedback_grant',
        bizId: 3,
        pointsDelta: 15,
        balanceAfter: 30,
        remark: '重新提交反馈积分',
        createdAt: '2026-03-11 09:00:00'
      },
      {
        ledgerId: 7,
        changeType: 'earn',
        bizType: 'activity_feedback_grant',
        bizId: 2,
        pointsDelta: 15,
        balanceAfter: 30,
        remark: '春季健步行首次反馈积分',
        createdAt: '2026-03-10 13:15:00'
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
