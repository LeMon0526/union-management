import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createGetMemberActivityFeedbackHandler,
  createResubmitMemberActivityFeedbackHandler,
  createSubmitMemberActivityFeedbackHandler
} from '../src/modules/activity/activity.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('member feedback handlers', () => {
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

  test('submits feedback with images and grants feedback points in the same transaction', async () => {
    const handler = createSubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
      },
      body: {
        content: '活动组织紧凑，互动环节设计得很好。',
        imageFileIds: [4],
        videoFileIds: []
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
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      activityId: 1,
      userId: 4,
      reviewStatus: 'pending',
      pointsGranted: 15
    });

    const feedback = db
      .prepare(
        `
          SELECT id, content, review_status, registration_id, signin_record_id
          FROM activity_feedback
          WHERE activity_id = 1 AND user_id = 4
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, media_type, sort
          FROM activity_feedback_media
          WHERE feedback_id = ?
          ORDER BY sort ASC, id ASC
        `
      )
      .all(feedback.id);
    const account = db
      .prepare(
        `
          SELECT available_points, earned_points
          FROM member_points_account
          WHERE user_id = 4
        `
      )
      .get();
    const grantRecord = db
      .prepare(
        `
          SELECT rule_code, biz_type, biz_id, points
          FROM member_points_grant_record
          WHERE user_id = 4
            AND rule_code = 'activity_feedback'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const ledger = db
      .prepare(
        `
          SELECT change_type, biz_type, biz_id, points_delta, balance_after
          FROM member_points_ledger
          WHERE user_id = 4
            AND biz_type = 'activity_feedback_grant'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(feedback).toMatchObject({
      content: '活动组织紧凑，互动环节设计得很好。',
      review_status: 'pending'
    });
    expect(mediaRows).toEqual([
      { file_id: 4, media_type: 'image', sort: 1 }
    ]);
    expect(account).toMatchObject({
      available_points: 30,
      earned_points: 70
    });
    expect(grantRecord).toMatchObject({
      rule_code: 'activity_feedback',
      biz_type: 'activity_feedback_grant',
      biz_id: feedback.id,
      points: 15
    });
    expect(ledger).toMatchObject({
      change_type: 'earn',
      biz_type: 'activity_feedback_grant',
      biz_id: feedback.id,
      points_delta: 15,
      balance_after: 30
    });
  });

  test('rejects feedback submission when the member has not signed in', async () => {
    const handler = createSubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
      },
      body: {
        content: '培训内容很实用。',
        imageFileIds: [],
        videoFileIds: []
      },
      user: {
        id: 5
      },
      app: {
        locals: {
          db,
          env
        }
      }
    };

    await handler(request, response, next);

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 400,
      message: 'Activity sign-in is required before feedback submission'
    });
  });

  test('rejects feedback submission when a non-rejected feedback already exists', async () => {
    const handler = createSubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
      },
      body: {
        content: '再次补充反馈。',
        imageFileIds: [4],
        videoFileIds: []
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

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 409,
      message: 'Activity feedback already submitted'
    });
  });

  test('rejects feedback submission with video attachments while video upload is reserved', async () => {
    const handler = createSubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
      },
      body: {
        content: '图片反馈先行，视频暂不开放。',
        imageFileIds: [4],
        videoFileIds: [5]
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

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 400,
      message: 'Activity feedback video upload is not enabled yet'
    });
  });

  test('returns the latest feedback record with grouped media and points info', async () => {
    const handler = createGetMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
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
      feedbackId: 1,
      content: '活动组织得很顺畅，路线安排合理，现场氛围很好。',
      reviewStatus: 'approved',
      rejectReason: null,
      pointsGrantAmount: 15,
      pointsReversalAmount: 0
    });
    expect(response.body.images).toEqual([
      {
        fileId: 4,
        url: '/uploads/feedback/member01-photo-1.jpg'
      }
    ]);
    expect(response.body.videos).toEqual([
      {
        fileId: 5,
        url: '/uploads/feedback/member01-video-1.mp4'
      }
    ]);
  });

  test('returns 404 when the member has not submitted feedback for the activity', async () => {
    const handler = createGetMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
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

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 404,
      message: 'Activity feedback not found'
    });
  });

  test('resubmits feedback from the latest rejected record and grants points again', async () => {
    db.prepare(
      `
        UPDATE activity_feedback
        SET review_status = 'rejected',
            reject_reason = '请补充更具体的活动感受。'
        WHERE id = 3
      `
    ).run();

    const handler = createResubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
      },
      body: {
        content: '重新补充真实活动感受。',
        imageFileIds: [6, 7],
        videoFileIds: []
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
    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      activityId: 1,
      userId: 3,
      reviewStatus: 'pending',
      pointsGranted: 15
    });

    const feedback = db
      .prepare(
        `
          SELECT id, review_status, resubmit_from_id, revision_no, content
          FROM activity_feedback
          WHERE activity_id = 1 AND user_id = 3
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();
    const mediaRows = db
      .prepare(
        `
          SELECT file_id, media_type, sort
          FROM activity_feedback_media
          WHERE feedback_id = ?
          ORDER BY sort ASC, id ASC
        `
      )
      .all(feedback.id);
    const account = db
      .prepare(
        `
          SELECT available_points, earned_points
          FROM member_points_account
          WHERE user_id = 3
        `
      )
      .get();
    const ledger = db
      .prepare(
        `
          SELECT change_type, biz_type, biz_id, points_delta, balance_after
          FROM member_points_ledger
          WHERE user_id = 3
            AND biz_type = 'activity_feedback_grant'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(feedback).toMatchObject({
      review_status: 'pending',
      resubmit_from_id: 3,
      revision_no: 3,
      content: '重新补充真实活动感受。'
    });
    expect(mediaRows).toEqual([
      { file_id: 6, media_type: 'image', sort: 1 },
      { file_id: 7, media_type: 'image', sort: 2 }
    ]);
    expect(account).toMatchObject({
      available_points: 30,
      earned_points: 50
    });
    expect(ledger).toMatchObject({
      change_type: 'earn',
      biz_type: 'activity_feedback_grant',
      biz_id: feedback.id,
      points_delta: 15,
      balance_after: 30
    });
  });

  test('rejects feedback resubmission when the latest feedback is not rejected', async () => {
    const handler = createResubmitMemberActivityFeedbackHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
      },
      body: {
        content: '再次补充。',
        imageFileIds: [4],
        videoFileIds: []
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

    expect(response.body).toBeNull();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 409,
      message: 'Latest activity feedback is not eligible for resubmission'
    });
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
