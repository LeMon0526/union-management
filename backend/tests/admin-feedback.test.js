import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { adminAuthContext } from '../src/middlewares/auth-context.js';
import {
  createApproveActivityFeedbackHandler,
  createGetAdminActivityDetailHandler,
  createGetAdminActivityFeedbacksHandler,
  createGetAdminFeedbackDetailHandler,
  createGetAdminActivityRegistrationsHandler,
  createGetAdminActivitySigninsHandler,
  createListAdminActivitiesHandler,
  createRejectActivityFeedbackHandler
} from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin auth context', () => {
  let db;

  beforeEach(() => {
    db = createSeededTestDatabase();
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('allows admin user from x-user-id header', () => {
    const req = createMockRequest({
      headers: {
        'x-user-id': '1'
      },
      app: {
        locals: {
          db
        }
      }
    });
    const res = createMockResponse();
    const next = vi.fn();

    adminAuthContext(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toMatchObject({
      id: 1,
      role: 'admin'
    });
  });

  test('rejects non-admin user', () => {
    const req = createMockRequest({
      headers: {
        'x-user-id': '2'
      },
      app: {
        locals: {
          db
        }
      }
    });
    const res = createMockResponse();
    const next = vi.fn();

    adminAuthContext(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({
      message: 'Admin access required'
    });
  });
});

describe('admin feedback handlers', () => {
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

  test('lists admin activities with keyword filter', async () => {
    const handler = createListAdminActivitiesHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      query: {
        keyword: '安全',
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
      activityId: 2,
      title: '安全生产培训',
      signupStatus: 'closed',
      feedbackEnabled: true
    });
  });

  test('returns admin activity detail for form backfill', async () => {
    const handler = createGetAdminActivityDetailHandler();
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
    expect(response.body).toMatchObject({
      activityId: 1,
      title: '春季健步行',
      coverFileId: 1,
      capacity: 100,
      signupStatus: 'closed',
      feedbackEnabled: true
    });
    expect(Array.isArray(response.body.galleryFileIds)).toBe(true);
  });

  test('returns 404 when admin activity detail does not exist', async () => {
    const handler = createGetAdminActivityDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '999'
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
      message: 'Activity not found',
      statusCode: 404
    });
  });

  test('lists activity feedbacks with points grant and reversal status', async () => {
    const handler = createGetAdminActivityFeedbacksHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
      },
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
    expect(response.body.total).toBe(3);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          feedbackId: 1,
          userId: 2,
          userName: '张三',
          reviewStatus: 'approved',
          pointsGrantStatus: 'granted',
          pointsReversalStatus: 'not_reversed'
        }),
        expect.objectContaining({
          feedbackId: 2,
          userId: 3,
          userName: '李四',
          reviewStatus: 'rejected',
          pointsGrantStatus: 'granted',
          pointsReversalStatus: 'reversed'
        }),
        expect.objectContaining({
          feedbackId: 3,
          userId: 3,
          userName: '李四',
          reviewStatus: 'pending',
          pointsGrantStatus: 'granted',
          pointsReversalStatus: 'not_reversed'
        })
      ])
    );
  });

  test('lists activity registrations with member and progress status', async () => {
    const handler = createGetAdminActivityRegistrationsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
      },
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
    expect(response.body.total).toBe(4);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          registrationId: 1,
          userId: 2,
          userName: '张三',
          registrationStatus: 'signed_in',
          signinStatus: 'success',
          feedbackStatus: 'approved'
        }),
        expect.objectContaining({
          registrationId: 4,
          userId: 5,
          userName: '赵六',
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted'
        })
      ])
    );
  });

  test('lists activity signins with registration and feedback linkage', async () => {
    const handler = createGetAdminActivitySigninsHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
      },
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
    expect(response.body.total).toBe(3);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          signinRecordId: 1,
          registrationId: 1,
          userId: 2,
          userName: '张三',
          signinMethod: 'qr',
          signinStatus: 'success',
          feedbackStatus: 'approved'
        }),
        expect.objectContaining({
          signinRecordId: 2,
          registrationId: 2,
          userId: 3,
          userName: '李四',
          signinMethod: 'qr',
          signinStatus: 'success',
          feedbackStatus: 'pending'
        })
      ])
    );
  });

  test('returns admin feedback detail with media, review logs and points records', async () => {
    const handler = createGetAdminFeedbackDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        feedbackId: '3'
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
      feedbackId: 3,
      reviewStatus: 'pending',
      revisionNo: 2,
      member: {
        userId: 3,
        name: '李四'
      },
      activity: {
        activityId: 1,
        title: '春季健步行'
      },
      pointsGrantRecord: {
        points: 15,
        bizId: 3
      },
      pointsReversalRecord: null
    });
    expect(response.body.images).toEqual([
      {
        fileId: 7,
        url: '/uploads/feedback/member02-photo-2.jpg'
      }
    ]);
    expect(response.body.videos).toEqual([
      {
        fileId: 11,
        url: '/uploads/feedback/member02-resubmit-video-1.mp4',
        duration: 12
      }
    ]);
    expect(response.body.reviewLogs).toEqual([]);
  });

  test('approves pending feedback without changing points', async () => {
    const handler = createApproveActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        feedbackId: '3'
      },
      body: {},
      app: {
        locals: {
          db,
          env
        }
      }
    });

    const beforeAccount = db
      .prepare(
        `
          SELECT available_points, reversed_points
          FROM member_points_account
          WHERE user_id = 3
        `
      )
      .get();

    await handler(request, response, next);

    const afterAccount = db
      .prepare(
        `
          SELECT available_points, reversed_points
          FROM member_points_account
          WHERE user_id = 3
        `
      )
      .get();
    const reviewLog = db
      .prepare(
        `
          SELECT action_type, reason, operator_id
          FROM activity_feedback_review_log
          WHERE feedback_id = 3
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
          WHERE module = 'feedback'
            AND biz_id = 3
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      feedbackId: 3,
      reviewStatus: 'approved'
    });
    expect(afterAccount).toEqual(beforeAccount);
    expect(reviewLog).toMatchObject({
      action_type: 'approve',
      operator_id: 1
    });
    expect(operationLog).toMatchObject({
      module: 'feedback',
      biz_id: '3',
      action: 'approve',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"reviewStatus":"approved"');
  });

  test('rejects pending feedback and reverses granted points in the same transaction', async () => {
    const handler = createRejectActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        feedbackId: '3'
      },
      body: {
        reason: '内容仍然偏泛，请补充更具体的现场反馈。'
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const feedback = db
      .prepare(
        `
          SELECT review_status, reject_reason
          FROM activity_feedback
          WHERE id = 3
        `
      )
      .get();
    const account = db
      .prepare(
        `
          SELECT available_points, reversed_points
          FROM member_points_account
          WHERE user_id = 3
        `
      )
      .get();
    const ledger = db
      .prepare(
        `
          SELECT change_type, biz_type, biz_id, points_delta, balance_after, created_by
          FROM member_points_ledger
          WHERE user_id = 3
            AND biz_type = 'activity_feedback_reversal'
            AND biz_id = 3
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const reviewLog = db
      .prepare(
        `
          SELECT action_type, reason, operator_id
          FROM activity_feedback_review_log
          WHERE feedback_id = 3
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
          WHERE module = 'feedback'
            AND biz_id = 3
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      feedbackId: 3,
      reviewStatus: 'rejected',
      pointsReversed: 15
    });
    expect(feedback).toMatchObject({
      review_status: 'rejected',
      reject_reason: '内容仍然偏泛，请补充更具体的现场反馈。'
    });
    expect(account).toMatchObject({
      available_points: 0,
      reversed_points: 35
    });
    expect(ledger).toMatchObject({
      change_type: 'reverse',
      biz_type: 'activity_feedback_reversal',
      biz_id: 3,
      points_delta: -15,
      balance_after: 0,
      created_by: 1
    });
    expect(reviewLog).toMatchObject({
      action_type: 'reject',
      reason: '内容仍然偏泛，请补充更具体的现场反馈。',
      operator_id: 1
    });
    expect(operationLog).toMatchObject({
      module: 'feedback',
      biz_id: '3',
      action: 'reject',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"pointsReversed":15');
  });
});

function createMockRequest(overrides = {}) {
  const headers = overrides.headers ?? {};

  return {
    params: {},
    query: {},
    body: {},
    app: {
      locals: {}
    },
    get(name) {
      return headers[name.toLowerCase()] ?? headers[name] ?? null;
    },
    ...overrides
  };
}

function createAdminRequest(overrides = {}) {
  return createMockRequest({
    user: {
      id: 1,
      role: 'admin'
    },
    ...overrides
  });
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
