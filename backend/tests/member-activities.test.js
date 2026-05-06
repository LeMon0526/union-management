import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  createCancelMemberActivityRegistrationHandler,
  createGetMemberActivityDetailHandler,
  createListMemberActivitiesHandler,
  createListMyActivitiesHandler,
  createRegisterMemberActivityHandler,
  createSigninMemberActivityHandler
} from '../src/modules/activity/activity.handlers.js';
import {
  closeDatabase,
  createSeededTestDatabase
} from './helpers/create-test-db.js';

describe('member activity handlers', () => {
  let db;
  let env;

  beforeEach(() => {
    db = createSeededTestDatabase();
    env = {
      nodeEnv: 'test',
      serviceName: 'union-management-backend',
      now: '2026-03-31T15:00:00+08:00'
    };
  });

  afterEach(() => {
    closeDatabase(db);
  });

  test('lists activities with signup filter and current user registration status', async () => {
    const handler = createListMemberActivitiesHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        status: 'signup_open'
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
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      activityId: 3,
      title: '职工读书分享会',
      signupStatus: 'open',
      currentUserRegistrationStatus: 'registered'
    });
  });

  test('lists my activities with derived feedback status and action code', async () => {
    const handler = createListMyActivitiesHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      query: {
        status: 'feedback_pending'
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
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      activityId: 1,
      title: '春季健步行',
      registrationStatus: 'signed_in',
      signinStatus: 'signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      actionCode: 'submit_feedback'
    });
  });

  test('returns activity detail with register action for an unregistered member', async () => {
    const handler = createGetMemberActivityDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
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
      activityId: 2,
      title: '安全生产培训',
      registrationStatus: null,
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: false,
      canSignin: false,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });
  });

  test('returns activity detail with cancel action for a registered member', async () => {
    const handler = createGetMemberActivityDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '3'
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
      activityId: 3,
      title: '职工读书分享会',
      registrationStatus: 'registered',
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: true,
      canSignin: false,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });
  });

  test('returns activity detail with feedback action for a signed-in member without feedback', async () => {
    const handler = createGetMemberActivityDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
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
      activityId: 1,
      title: '春季健步行',
      registrationStatus: 'signed_in',
      signinStatus: 'signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: false,
      canSignin: false,
      canSubmitFeedback: true,
      canResubmitFeedback: false
    });
  });

  test('returns 404 when the activity does not exist', async () => {
    const handler = createGetMemberActivityDetailHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '999'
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
      statusCode: 404,
      message: 'Activity not found'
    });
  });

  test('registers an activity and grants signup points in the same transaction', async () => {
    const handler = createRegisterMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '3'
      },
      body: {},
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
      activityId: 3,
      userId: 3,
      registrationStatus: 'registered',
      pointsGranted: 5
    });

    const registration = db
      .prepare(
        `
          SELECT id, status
          FROM activity_registration
          WHERE activity_id = 3 AND user_id = 3
        `
      )
      .get();
    const activity = db
      .prepare(
        `
          SELECT registered_count
          FROM activity
          WHERE id = 3
        `
      )
      .get();
    const account = db
      .prepare(
        `
          SELECT available_points, earned_points
          FROM member_points_account
          WHERE user_id = 3
        `
      )
      .get();
    const grantRecord = db
      .prepare(
        `
          SELECT rule_code, biz_type, biz_id, points
          FROM member_points_grant_record
          WHERE user_id = 3
            AND rule_code = 'activity_register'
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
          WHERE user_id = 3
            AND biz_type = 'activity_register'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(registration).toMatchObject({
      status: 'registered'
    });
    expect(activity.registered_count).toBe(2);
    expect(account).toMatchObject({
      available_points: 20,
      earned_points: 40
    });
    expect(grantRecord).toMatchObject({
      rule_code: 'activity_register',
      biz_type: 'activity_register',
      biz_id: registration.id,
      points: 5
    });
    expect(ledger).toMatchObject({
      change_type: 'earn',
      biz_type: 'activity_register',
      biz_id: registration.id,
      points_delta: 5,
      balance_after: 20
    });
  });

  test('cancels a registered activity before sign-in and decrements the activity count', async () => {
    const handler = createCancelMemberActivityRegistrationHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '3'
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
      activityId: 3,
      registrationId: 7,
      registrationStatus: 'cancelled'
    });

    const registration = db
      .prepare(
        `
          SELECT id, status, cancelled_at, updated_at
          FROM activity_registration
          WHERE activity_id = 3 AND user_id = 2
        `
      )
      .get();
    const activity = db
      .prepare(
        `
          SELECT registered_count
          FROM activity
          WHERE id = 3
        `
      )
      .get();

    expect(registration).toMatchObject({
      id: 7,
      status: 'cancelled'
    });
    expect(registration.cancelled_at).not.toBeNull();
    expect(activity.registered_count).toBe(0);

    const detailHandler = createGetMemberActivityDetailHandler();
    const detailResponse = createMockResponse();
    const detailNext = vi.fn();
    await detailHandler(
      {
        params: {
          activityId: '3'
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
      },
      detailResponse,
      detailNext
    );

    expect(detailNext).not.toHaveBeenCalled();
    expect(detailResponse.body).toMatchObject({
      activityId: 3,
      registrationStatus: null,
      signinStatus: 'not_signed_in',
      canRegister: true,
      canCancelRegistration: false
    });
  });

  test('allows re-registration after cancellation by reactivating the cancelled row', async () => {
    const cancelHandler = createCancelMemberActivityRegistrationHandler();
    const cancelResponse = createMockResponse();
    const cancelNext = vi.fn();
    await cancelHandler(
      {
        params: {
          activityId: '3'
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
      },
      cancelResponse,
      cancelNext
    );

    expect(cancelNext).not.toHaveBeenCalled();

    const listHandler = createListMemberActivitiesHandler();
    const listResponse = createMockResponse();
    const listNext = vi.fn();
    await listHandler(
      {
        query: {
          status: 'signup_open'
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
      },
      listResponse,
      listNext
    );

    expect(listNext).not.toHaveBeenCalled();
    expect(listResponse.body.items[0]).toMatchObject({
      activityId: 3,
      currentUserRegistrationStatus: null
    });

    const registerHandler = createRegisterMemberActivityHandler();
    const registerResponse = createMockResponse();
    const registerNext = vi.fn();
    await registerHandler(
      {
        params: {
          activityId: '3'
        },
        body: {},
        user: {
          id: 2
        },
        app: {
          locals: {
            db,
            env
          }
        }
      },
      registerResponse,
      registerNext
    );

    expect(registerNext).not.toHaveBeenCalled();
    expect(registerResponse.statusCode).toBe(201);
    expect(registerResponse.body).toMatchObject({
      activityId: 3,
      registrationId: 7,
      registrationStatus: 'registered'
    });

    const activity = db
      .prepare(
        `
          SELECT registered_count
          FROM activity
          WHERE id = 3
        `
      )
      .get();
    const registration = db
      .prepare(
        `
          SELECT id, status, cancelled_at, registered_at
          FROM activity_registration
          WHERE activity_id = 3 AND user_id = 2
        `
      )
      .get();

    expect(activity.registered_count).toBe(1);
    expect(registration).toMatchObject({
      id: 7,
      status: 'registered'
    });
    expect(registration.cancelled_at).toBeNull();
    expect(registration.registered_at).not.toBeNull();
  });

  test('does not grant duplicate signup points when re-registering a cancelled row with an existing grant record', async () => {
    db.prepare(
      `
        UPDATE activity
        SET signup_status = 'open'
        WHERE id = 1
      `
    ).run();

    const cancelHandler = createCancelMemberActivityRegistrationHandler();
    const cancelResponse = createMockResponse();
    const cancelNext = vi.fn();
    await cancelHandler(
      {
        params: {
          activityId: '1'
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
      },
      cancelResponse,
      cancelNext
    );

    expect(cancelNext).not.toHaveBeenCalled();

    const registerHandler = createRegisterMemberActivityHandler();
    const registerResponse = createMockResponse();
    const registerNext = vi.fn();
    await registerHandler(
      {
        params: {
          activityId: '1'
        },
        body: {},
        user: {
          id: 5
        },
        app: {
          locals: {
            db,
            env
          }
        }
      },
      registerResponse,
      registerNext
    );

    expect(registerNext).not.toHaveBeenCalled();
    expect(registerResponse.statusCode).toBe(201);
    expect(registerResponse.body).toMatchObject({
      activityId: 1,
      registrationId: 4,
      registrationStatus: 'registered',
      pointsGranted: 0
    });

    const grantRecords = db
      .prepare(
        `
          SELECT COUNT(*) AS total
          FROM member_points_grant_record
          WHERE user_id = 5
            AND rule_code = 'activity_register'
            AND biz_id = 4
        `
      )
      .get();
    const account = db
      .prepare(
        `
          SELECT available_points, earned_points
          FROM member_points_account
          WHERE user_id = 5
        `
      )
      .get();

    expect(grantRecords.total).toBe(1);
    expect(account).toMatchObject({
      available_points: 5,
      earned_points: 5
    });
  });

  test('rejects cancellation for a signed-in registration', async () => {
    const handler = createCancelMemberActivityRegistrationHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '1'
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
      statusCode: 409,
      message: 'Signed-in registration cannot be cancelled'
    });
  });

  test('returns 404 when no active registration exists for cancellation', async () => {
    const handler = createCancelMemberActivityRegistrationHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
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
      statusCode: 404,
      message: 'Active registration not found'
    });
  });

  test('rejects duplicate activity registration', async () => {
    const handler = createRegisterMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '3'
      },
      body: {},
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
      message: 'Activity already registered'
    });
  });

  test('rejects registration when signup is not open', async () => {
    const handler = createRegisterMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
      },
      body: {},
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
      statusCode: 400,
      message: 'Activity signup is not open'
    });
  });

  test('signs in a registered member and grants signin points in the same transaction', async () => {
    const handler = createSigninMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
      },
      body: {
        qrCode: 'SAFETY_TRAINING_SIGNIN'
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
      activityId: 2,
      userId: 4,
      registrationStatus: 'signed_in',
      signinMethod: 'qr',
      pointsGranted: 10
    });

    const registration = db
      .prepare(
        `
          SELECT id, status
          FROM activity_registration
          WHERE activity_id = 2 AND user_id = 4
        `
      )
      .get();
    const signinRecord = db
      .prepare(
        `
          SELECT registration_id, signin_method, status
          FROM activity_signin_record
          WHERE activity_id = 2 AND user_id = 4
        `
      )
      .get();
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
            AND rule_code = 'activity_signin'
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
            AND biz_type = 'activity_signin'
          ORDER BY id DESC
          LIMIT 1
        `
      )
      .get();

    expect(registration).toMatchObject({
      status: 'signed_in'
    });
    expect(signinRecord).toMatchObject({
      registration_id: registration.id,
      signin_method: 'qr',
      status: 'success'
    });
    expect(account).toMatchObject({
      available_points: 25,
      earned_points: 65
    });
    expect(grantRecord).toMatchObject({
      rule_code: 'activity_signin',
      biz_type: 'activity_signin',
      biz_id: response.body.signinRecordId,
      points: 10
    });
    expect(ledger).toMatchObject({
      change_type: 'earn',
      biz_type: 'activity_signin',
      biz_id: response.body.signinRecordId,
      points_delta: 10,
      balance_after: 25
    });
  });

  test('rejects sign-in when the member is not registered for the activity', async () => {
    const handler = createSigninMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
      },
      body: {
        qrCode: 'SAFETY_TRAINING_SIGNIN'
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
      statusCode: 400,
      message: 'Activity registration is required before sign-in'
    });
  });

  test('rejects sign-in when the qr code is invalid', async () => {
    const handler = createSigninMemberActivityHandler();
    const response = createMockResponse();
    const next = vi.fn();
    const request = {
      params: {
        activityId: '2'
      },
      body: {
        qrCode: 'INVALID_SIGNIN_CODE'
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
      message: 'Sign-in QR code is invalid'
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
