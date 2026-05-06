import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createCreateAdminActivityHandler,
  createUpdateAdminActivityHandler
} from '../src/modules/admin/admin.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('admin activity write handlers', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createSeededTestDatabase();
    env = {
      nodeEnv: 'test',
      serviceName: 'union-management-backend',
      now: '2026-04-01T10:00:00+08:00'
    };
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('creates draft activity and stores gallery media', async () => {
    const handler = createCreateAdminActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      body: {
        title: '五一观影活动',
        summary: '组织会员观影交流。',
        content: '集中观影并进行现场交流。',
        location: '职工活动中心',
        coverFileId: 1,
        galleryFileIds: [2, 3],
        startAt: '2026-05-01 14:00:00',
        endAt: '2026-05-01 17:00:00',
        signupStartAt: '2026-04-10 09:00:00',
        signupEndAt: '2026-04-28 18:00:00',
        capacity: 120,
        feedbackEnabled: true,
        feedbackStartAt: '2026-05-01 17:00:00',
        feedbackEndAt: '2026-05-10 23:59:59',
        publishNow: false
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const activity = db
      .prepare(
        `
          SELECT
            title,
            status,
            signup_status,
            cover_file_id,
            created_by,
            updated_by
          FROM activity
          WHERE id = ?
        `
      )
      .get(response.body.activityId);
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, media_type, purpose, sort
          FROM activity_media
          WHERE activity_id = ?
          ORDER BY sort ASC, id ASC
        `
      )
      .all(response.body.activityId);
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'activity'
            AND biz_id = ?
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get(String(response.body.activityId));

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      title: '五一观影活动',
      status: 'draft',
      signupStatus: 'not_started',
      feedbackEnabled: true
    });
    expect(activity).toMatchObject({
      title: '五一观影活动',
      status: 'draft',
      signup_status: 'not_started',
      cover_file_id: 1,
      created_by: 1,
      updated_by: 1
    });
    expect(mediaRows).toEqual([
      {
        file_id: 2,
        media_type: 'image',
        purpose: 'gallery',
        sort: 1
      },
      {
        file_id: 3,
        media_type: 'image',
        purpose: 'gallery',
        sort: 2
      }
    ]);
    expect(operationLog).toMatchObject({
      module: 'activity',
      biz_id: String(response.body.activityId),
      action: 'create',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"title":"五一观影活动"');
  });

  test('creates published activity and derives statuses from time window', async () => {
    const handler = createCreateAdminActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      body: {
        title: '职工羽毛球赛',
        summary: '春季羽毛球友谊赛。',
        content: '按部门分组进行友谊比赛。',
        location: '体育馆',
        coverFileId: 2,
        galleryFileIds: [],
        startAt: '2026-04-18 09:00:00',
        endAt: '2026-04-18 12:00:00',
        signupStartAt: '2026-03-25 09:00:00',
        signupEndAt: '2026-04-10 18:00:00',
        capacity: 64,
        feedbackEnabled: true,
        feedbackStartAt: '2026-04-18 12:00:00',
        feedbackEndAt: '2026-04-25 23:59:59',
        publishNow: true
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
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      title: '职工羽毛球赛',
      status: 'published',
      signupStatus: 'open'
    });
  });

  test('updates activity and replaces gallery media while keeping published mode', async () => {
    db.prepare(
      `
        INSERT INTO activity_media (activity_id, file_id, media_type, purpose, sort)
        VALUES (3, 1, 'image', 'gallery', 1)
      `
    ).run();

    const handler = createUpdateAdminActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '3'
      },
      body: {
        title: '职工读书分享会升级版',
        summary: '围绕年度主题书单进行扩展交流。',
        content: '增加分组讨论和现场提问环节。',
        location: '职工书屋二层',
        coverFileId: 3,
        galleryFileIds: [2],
        startAt: '2026-04-09 19:00:00',
        endAt: '2026-04-09 21:30:00',
        signupStartAt: '2026-03-25 09:00:00',
        signupEndAt: '2026-04-08 18:00:00',
        capacity: 60,
        feedbackEnabled: true,
        feedbackStartAt: '2026-04-09 21:30:00',
        feedbackEndAt: '2026-04-21 23:59:59',
        publishNow: true
      },
      app: {
        locals: {
          db,
          env
        }
      }
    });

    await handler(request, response, next);

    const activity = db
      .prepare(
        `
          SELECT title, location, capacity, status, signup_status, updated_by
          FROM activity
          WHERE id = 3
        `
      )
      .get();
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, sort
          FROM activity_media
          WHERE activity_id = 3
          ORDER BY sort ASC, id ASC
        `
      )
      .all();
    const operationLog = db
      .prepare(
        `
          SELECT module, biz_id, action, operator_id, detail
          FROM operation_log
          WHERE module = 'activity'
            AND biz_id = 3
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      activityId: 3,
      title: '职工读书分享会升级版',
      status: 'published',
      signupStatus: 'open'
    });
    expect(activity).toMatchObject({
      title: '职工读书分享会升级版',
      location: '职工书屋二层',
      capacity: 60,
      status: 'published',
      signup_status: 'open',
      updated_by: 1
    });
    expect(mediaRows).toEqual([
      {
        file_id: 2,
        sort: 1
      }
    ]);
    expect(operationLog).toMatchObject({
      module: 'activity',
      biz_id: '3',
      action: 'update',
      operator_id: 1
    });
    expect(operationLog.detail).toContain('"title":"职工读书分享会升级版"');
  });

  test('rejects updating capacity below current registered count', async () => {
    const handler = createUpdateAdminActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = createAdminRequest({
      params: {
        activityId: '1'
      },
      body: {
        title: '春季健步行',
        summary: '春季户外健步活动，倡导健康生活。',
        content: '组织会员参加春季健步行活动，现场签到并完成活动反馈。',
        location: '滨江公园',
        coverFileId: 1,
        galleryFileIds: [],
        startAt: '2026-03-10 09:00:00',
        endAt: '2026-03-10 12:00:00',
        signupStartAt: '2026-03-01 09:00:00',
        signupEndAt: '2026-03-09 18:00:00',
        capacity: 3,
        feedbackEnabled: true,
        feedbackStartAt: '2026-03-10 12:00:00',
        feedbackEndAt: '2026-03-20 23:59:59',
        publishNow: true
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
      statusCode: 422,
      message: 'Capacity cannot be less than current registrations'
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
