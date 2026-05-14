import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createAdminApi } from '../../../../api/admin.js';
import { createHttpClient } from '../../../../api/http.js';
import { createMemberApi } from '../../../../api/member.js';
import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import {
  formatFeedbackMode,
  formatFeedbackReviewStatus,
  formatDateTime,
  formatAdminRewardStatus,
  formatRewardRedemptionStatus
} from '../../../../shared/utils/format.js';
import { mockJsonResponse } from '../../../../test/mock-fetch.js';
import { createJsonResponse, createMockResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;

function mockFetchSequence(...responses) {
  const fetchSpy = vi.fn();

  responses.forEach((response) => {
    fetchSpy.mockResolvedValueOnce(createJsonResponse(response));
  });

  globalThis.fetch = fetchSpy;

  return fetchSpy;
}

function mockFetchOnce(response) {
  return mockFetchSequence(response);
}

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return {
    promise,
    reject,
    resolve
  };
}

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

async function renderRoute(path, { userId = '2' } = {}) {
  window.history.replaceState(null, '', path);
  session.setUserId(userId);

  const router = createAppRouter({ session });
  router.start();
  await router.isReady();

  const wrapper = mount(
    {
      components: { RouterView },
      template: '<RouterView />'
    },
    {
      global: {
        plugins: [router]
      }
    }
  );

  activeRouter = router;
  activeWrapper = wrapper;

  await flushUi();

  return { router, wrapper };
}

function findButtonByText(wrapper, text) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

describe('task 1 admin rewards and feedback api', () => {
  test('lists admin rewards through the rewards endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.getRewards({
      page: 2,
      pageSize: 10,
      status: 'enabled'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/rewards?page=2&pageSize=10&status=enabled',
      expect.any(Object)
    );
  });

  test('ships reward redemptions through the shipping endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ redemptionId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.shipRewardRedemption(3, {
      company: '顺丰',
      trackingNo: 'SF123456789'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/reward-redemptions/3/ship',
      expect.objectContaining({
        body: JSON.stringify({
          company: '顺丰',
          trackingNo: 'SF123456789'
        }),
        method: 'POST'
      })
    );
  });

  test('gets admin reward redemption detail through the detail endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ redemptionId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.getRewardRedemptionDetail(3);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/reward-redemptions/3',
      expect.any(Object)
    );
  });

  test('lists admin activity feedbacks through the activity feedback endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.getActivityFeedbacks(3, {
      page: 2,
      pageSize: 10,
      reviewStatus: 'pending'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/activities/3/feedbacks?page=2&pageSize=10&reviewStatus=pending',
      expect.any(Object)
    );
  });

  test('gets admin feedback detail through the feedback detail endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ feedbackId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.getFeedbackDetail(3);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/feedbacks/3',
      expect.any(Object)
    );
  });

  test('rejects admin feedback through the rejection endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ feedbackId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.rejectFeedback(3, {
      reason: '内容过于笼统'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/feedbacks/3/reject',
      expect.objectContaining({
        body: JSON.stringify({
          reason: '内容过于笼统'
        }),
        method: 'POST'
      })
    );
  });

  test('approves admin feedback through the approval endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ feedbackId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.approveFeedback(3);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/feedbacks/3/approve',
      expect.objectContaining({
        method: 'POST'
      })
    );
  });

  test('approves admin reward redemptions through the approval endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ redemptionId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.approveRewardRedemption(3);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/reward-redemptions/3/approve',
      expect.objectContaining({
        method: 'POST'
      })
    );
  });

  test('rejects admin reward redemptions through the rejection endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ redemptionId: 3 }));
    const api = createAdminApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '1'
    });

    await api.rejectRewardRedemption(3, {
      reason: '库存不足'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/reward-redemptions/3/reject',
      expect.objectContaining({
        body: JSON.stringify({
          reason: '库存不足'
        }),
        method: 'POST'
      })
    );
  });

  test('formats admin reward status labels and completed redemption labels', () => {
    expect(formatAdminRewardStatus('enabled')).toBe('上架中');
    expect(formatAdminRewardStatus('disabled')).toBe('已下架');
    expect(formatRewardRedemptionStatus('approved')).toBe('待发货');
    expect(formatRewardRedemptionStatus('completed', '已完成')).toBe('已完成');
  });
});

beforeEach(() => {
  localStorage.clear();
  session.setUserId('2');
  window.history.replaceState(null, '', '/activities');
  globalThis.fetch = vi.fn();
});

afterEach(() => {
  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;
  vi.restoreAllMocks();
});

describe('task 3 shared HTTP client', () => {
  test('reads the user id dynamically for each request', async () => {
    const getUserId = vi.fn().mockReturnValueOnce('3').mockReturnValueOnce('4');
    const fetchSpy = vi.fn().mockImplementation(() => mockJsonResponse({ items: [] }));
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId
    });

    await request('/api/member/activities');
    await request('/api/member/activities');

    expect(fetchSpy.mock.calls[0][1].headers['x-user-id']).toBe('3');
    expect(fetchSpy.mock.calls[1][1].headers['x-user-id']).toBe('4');
    expect(getUserId).toHaveBeenCalledTimes(2);
  });

  test('does not force json headers onto form data requests', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ ok: true }));
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId: () => '3'
    });
    const formData = new FormData();
    formData.append('name', '张三');

    await request('/api/member/activities', {
      method: 'POST',
      body: formData
    });

    const [, requestOptions] = fetchSpy.mock.calls[0];

    expect(requestOptions.body).toBe(formData);
    expect(requestOptions.headers['Content-Type']).toBeUndefined();
  });

  test('parses object params for member activity requests', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ items: [] }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.getActivities({
      page: 2,
      pageSize: 10,
      keyword: '春季 健步走',
      status: 'open',
      tags: ['staff', 'family']
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities?page=2&pageSize=10&keyword=%E6%98%A5%E5%AD%A3+%E5%81%A5%E6%AD%A5%E8%B5%B0&status=open&tags=staff&tags=family',
      expect.any(Object)
    );
  });

  test('keeps non-GET method path construction intact', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ items: [] }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.registerActivity(42);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/42/registrations',
      expect.objectContaining({
        method: 'POST'
      })
    );
  });

  test('cancels activity registrations through the registration endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ activityId: 42 }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.cancelActivityRegistration(42);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/42/registrations',
      expect.objectContaining({
        method: 'DELETE'
      })
    );
  });

  test('submits member signins through the signin endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ activityId: 42 }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.signinActivity(42, {
      qrCode: 'SPRING_WALK_SIGNIN'
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/42/signins',
      expect.objectContaining({
        body: JSON.stringify({
          qrCode: 'SPRING_WALK_SIGNIN'
        }),
        method: 'POST'
      })
    );
  });

  test('gets activity feedback detail through the feedback endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 9 }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.getActivityFeedback(3);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/3/feedback',
      expect.any(Object)
    );
  });

  test('submits activity feedback through the feedback endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 10 }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.submitActivityFeedback(3, {
      content: '现场互动组织得很顺。',
      imageFileIds: [4],
      videoFileIds: [5]
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/3/feedback',
      expect.objectContaining({
        body: JSON.stringify({
          content: '现场互动组织得很顺。',
          imageFileIds: [4],
          videoFileIds: [5]
        }),
        method: 'POST'
      })
    );
  });

  test('resubmits activity feedback through the resubmit endpoint', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 11 }));
    const api = createMemberApi({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      userId: '3'
    });

    await api.resubmitActivityFeedback(3, {
      content: '补充了更具体的现场感受。',
      imageFileIds: [],
      videoFileIds: []
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:3000/api/member/activities/3/feedback/resubmit',
      expect.objectContaining({
        body: JSON.stringify({
          content: '补充了更具体的现场感受。',
          imageFileIds: [],
          videoFileIds: []
        }),
        method: 'POST'
      })
    );
  });

  test('formats feedback review status labels', () => {
    expect(formatFeedbackReviewStatus('pending')).toBe('待审核');
    expect(formatFeedbackReviewStatus('rejected')).toBe('已驳回');
    expect(formatFeedbackReviewStatus('approved')).toBe('已通过');
    expect(formatFeedbackReviewStatus('unknown')).toBe('unknown');
  });

  test('formats feedback submit mode labels', () => {
    expect(formatFeedbackMode({ canSubmitFeedback: true })).toBe('首次提交');
    expect(formatFeedbackMode({ canResubmitFeedback: true })).toBe('重新填报');
    expect(formatFeedbackMode({ feedbackReviewStatus: 'rejected' })).toBe('重新填报');
    expect(formatFeedbackMode()).toBe('查看反馈');
  });

  test('surfaces backend error details from non-ok responses', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      createMockResponse({ message: '活动不存在', error: 'not_found' }, {
        status: 404,
        statusText: 'Not Found',
        headers: {
          'content-type': 'application/json'
        }
      })
    );
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId: () => '3'
    });

    await expect(request('/api/member/activities/999')).rejects.toMatchObject({
      message: '活动不存在',
      debugMessage: 'Request failed with status 404 Not Found: 活动不存在',
      status: 404,
      statusText: 'Not Found',
      details: {
        message: '活动不存在',
        error: 'not_found'
      }
    });
  });

  test('uses friendly fallback messages instead of exposing HTTP status text', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      createMockResponse('<pre>TypeError: Cannot read properties of undefined</pre>', {
        status: 500,
        statusText: 'Internal Server Error',
        headers: {
          'content-type': 'text/html'
        }
      })
    );
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId: () => '3'
    });

    await expect(request('/api/member/activities')).rejects.toMatchObject({
      message: '服务暂时不可用，请稍后重试',
      debugMessage: expect.stringContaining('Request failed with status 500 Internal Server Error'),
      status: 500
    });
  });

  test('parses successful text responses without assuming json', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      createMockResponse('ok', {
        status: 200,
        headers: {
          'content-type': 'text/plain; charset=utf-8'
        }
      })
    );
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId: () => '3'
    });

    await expect(request('/health')).resolves.toBe('ok');
  });

  test('reads malformed json bodies once and returns the raw text', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      createMockResponse('{"message":"oops"', {
        status: 200,
        headers: {
          'content-type': 'application/json'
        }
      })
    );
    const request = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchSpy,
      getUserId: () => '3'
    });

    await expect(request('/broken')).resolves.toBe('{"message":"oops"');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe('task 4 member activity pages', () => {
  test('uploads selected images before submitting first feedback and redirects to the feedback detail page', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          fileId: 41,
          fileName: '现场照片.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1024,
          url: 'data:image/jpeg;base64,aW1hZ2U='
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          feedbackId: 10,
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 09:00:00'
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          content: '活动现场组织有序，互动体验很好。',
          feedbackId: 10,
          images: [{ fileId: 41, url: 'data:image/jpeg;base64,aW1hZ2U=' }],
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 09:00:00',
          videos: []
        })
      );
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    expect(wrapper.text()).toContain('首次提交');
    expect(wrapper.text()).toContain('上传图片');
    expect(wrapper.text()).not.toContain('演示视频');

    await wrapper.get('textarea').setValue('活动现场组织有序，互动体验很好。');
    const imageFile = new File(['image'], '现场照片.jpg', {
      type: 'image/jpeg'
    });
    Object.defineProperty(imageFile, 'size', {
      value: 1024
    });
    const fileInput = wrapper.get('input[type="file"]');
    Object.defineProperty(fileInput.element, 'files', {
      configurable: true,
      value: [imageFile]
    });
    await fileInput.trigger('change');
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('现场照片.jpg');
    });
    await wrapper.get('form').trigger('submit.prevent');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(
        2,
        '/api/common/uploads',
        expect.objectContaining({
          body: expect.stringContaining('"bizType":"feedback_image"'),
          method: 'POST'
        })
      );
      expect(fetchSpy).toHaveBeenNthCalledWith(
        3,
        '/api/member/activities/3/feedback',
        expect.objectContaining({
          body: JSON.stringify({
            content: '活动现场组织有序，互动体验很好。',
            imageFileIds: [41],
            videoFileIds: []
          }),
          method: 'POST'
        })
      );
    });

    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/activities/3/feedback');
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('反馈详情');
    });
  });

  test('shows a submission error and restores the submit button after failure', async () => {
    const submitDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockImplementationOnce(() => submitDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    await wrapper.get('textarea').setValue('提交失败场景。');
    await wrapper.get('form').trigger('submit.prevent');

    expect(wrapper.get('button').attributes('disabled')).toBeDefined();

    submitDeferred.reject(
      Object.assign(new Error('提交失败'), {
        status: 500,
        statusText: 'Internal Server Error'
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('提交失败');
    });
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
  });

  test('blocks oversized feedback images before upload', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      );
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    const imageFile = new File(['image'], '超大图片.jpg', {
      type: 'image/jpeg'
    });
    Object.defineProperty(imageFile, 'size', {
      value: 5 * 1024 * 1024 + 1
    });
    const fileInput = wrapper.get('input[type="file"]');
    Object.defineProperty(fileInput.element, 'files', {
      configurable: true,
      value: [imageFile]
    });
    await fileInput.trigger('change');

    expect(wrapper.text()).toContain('单张图片不能超过 5MB。');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  test('resubmits rejected feedback with a blank draft and redirects to the feedback detail page', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          content: '旧反馈内容。',
          feedbackId: 12,
          images: [{ fileId: 6, url: '/uploads/feedback/member02-photo-1.jpg' }],
          rejectReason: '请补充更多现场细节。',
          reviewStatus: 'rejected',
          submittedAt: '2026-04-01 10:30:00',
          videos: [{ fileId: 11, url: '/uploads/feedback/member02-resubmit-video-1.mp4' }]
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          fileId: 61,
          fileName: '补充照片.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1024,
          url: 'data:image/jpeg;base64,aW1hZ2U='
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          feedbackId: 13,
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 10:00:00'
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          content: '补充了更具体的现场感受。',
          feedbackId: 13,
          images: [{ fileId: 61, url: 'data:image/jpeg;base64,aW1hZ2U=' }],
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 10:00:00',
          videos: []
        })
      );
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3/feedback/write');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('重新填报');
    });

    expect(wrapper.text()).toContain('请补充更多现场细节。');
    expect(wrapper.get('textarea').element.value).toBe('');
    expect(wrapper.text()).toContain('上传图片');

    await wrapper.get('textarea').setValue('补充了更具体的现场感受。');
    const imageFile = new File(['image'], '补充照片.jpg', {
      type: 'image/jpeg'
    });
    Object.defineProperty(imageFile, 'size', {
      value: 1024
    });
    const fileInput = wrapper.get('input[type="file"]');
    Object.defineProperty(fileInput.element, 'files', {
      configurable: true,
      value: [imageFile]
    });
    await fileInput.trigger('change');
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('补充照片.jpg');
    });
    await wrapper.get('form').trigger('submit.prevent');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(
        2,
        '/api/common/uploads',
        expect.objectContaining({
          body: expect.stringContaining('"bizType":"feedback_image"'),
          method: 'POST'
        })
      );
      expect(fetchSpy).toHaveBeenNthCalledWith(
        3,
        '/api/member/activities/3/feedback/resubmit',
        expect.objectContaining({
          body: JSON.stringify({
            content: '补充了更具体的现场感受。',
            imageFileIds: [61],
            videoFileIds: []
          }),
          method: 'POST'
        })
      );
    });

    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/activities/3/feedback');
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('反馈详情');
    });
  });

  test('ignores an earlier submit success after a route change and keeps the new write page active', async () => {
    const submitDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockImplementationOnce(() => submitDeferred.promise)
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          feedbackId: 18,
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 12:00:00'
        })
      );
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    await wrapper.get('textarea').setValue('路由切换时提交。');
    await wrapper.get('form').trigger('submit.prevent');

    await router.push('/activities/4/feedback/write');

    submitDeferred.resolve(
      createJsonResponse({
        activityId: 3,
        feedbackId: 17,
        reviewStatus: 'pending',
        submittedAt: '2026-04-02 11:30:00'
      })
    );

    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/activities/4/feedback/write');
    });
    await vi.waitFor(() => {
      expect(wrapper.get('button').exists()).toBe(true);
    });
    expect(wrapper.text()).not.toContain('反馈详情');
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/3/feedback', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(3, '/api/member/activities/4/feedback', expect.any(Object));
  });

  test('keeps the new write page interactive when an earlier submit fails after a route change', async () => {
    const submitDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockImplementationOnce(() => submitDeferred.promise)
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 4,
          feedbackId: 19,
          reviewStatus: 'pending',
          submittedAt: '2026-04-02 12:30:00'
        })
      );
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    await wrapper.get('textarea').setValue('旧活动提交内容。');
    await wrapper.get('form').trigger('submit.prevent');
    await router.push('/activities/4/feedback/write');

    submitDeferred.reject(
      Object.assign(new Error('旧活动提交失败'), {
        status: 500,
        statusText: 'Internal Server Error'
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).not.toContain('旧活动提交失败');
      expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
    });

    await wrapper.get('textarea').setValue('新活动提交内容。');
    await wrapper.get('form').trigger('submit.prevent');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(
        4,
        '/api/member/activities/4/feedback',
        expect.objectContaining({
          body: JSON.stringify({
            content: '新活动提交内容。',
            imageFileIds: [],
            videoFileIds: []
          }),
          method: 'POST'
        })
      );
    });
  });

  test('shows a blocked state when the feedback is already pending or approved', async () => {
    mockFetchOnce({
      content: '已提交的反馈内容。',
      feedbackId: 14,
      images: [],
      rejectReason: null,
      reviewStatus: 'pending',
      submittedAt: '2026-04-02 11:00:00',
      videos: []
    });

    const { wrapper } = await renderRoute('/activities/3/feedback/write');

    await flushUi();

    expect(wrapper.text()).toContain('无法编辑');
    expect(wrapper.text()).toContain('反馈详情');
  });

  test('renders rejected feedback detail and links to resubmission', async () => {
    mockFetchOnce({
      content: '现场组织有序，参与感很好。',
      feedbackId: 12,
      images: [{ fileId: 4, url: '/uploads/feedback/member01-photo-1.jpg' }],
      rejectReason: '请补充活动现场细节。',
      reviewStatus: 'rejected',
      submittedAt: '2026-04-01 10:30:00'
      ,
      videos: [{ fileId: 5, url: '/uploads/feedback/member01-video-1.mp4' }]
    });

    const { router, wrapper } = await renderRoute('/activities/3/feedback');

    await flushUi();

    expect(wrapper.text()).toContain('反馈详情');
    expect(wrapper.text()).toContain('已驳回');
    expect(wrapper.text()).toContain(formatDateTime('2026-04-01 10:30:00'));
    expect(wrapper.text()).toContain('现场组织有序，参与感很好。');
    expect(wrapper.text()).toContain('请补充活动现场细节。');
    expect(wrapper.text()).toContain('已提交图片');
    expect(wrapper.text()).toContain('1 项');
    expect(wrapper.find('a[href="/uploads/feedback/member01-photo-1.jpg"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('已提交视频');
    expect(wrapper.find('a[href="/uploads/feedback/member01-video-1.mp4"]').exists()).toBe(true);

    await wrapper.find('a[href="/activities/3/feedback/write"]').trigger('click');

    expect(router.currentRoute.value.path).toBe('/activities/3/feedback/write');
  });

  test('shows a retry-only error state when feedback precheck fails with a non-404 error', async () => {
    const fetchSpy = vi
      .fn()
      .mockRejectedValueOnce(
        Object.assign(new Error('预检查失败'), {
          status: 500,
          statusText: 'Internal Server Error'
        })
      )
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: 'Activity feedback not found'
          },
          {
            status: 404,
            statusText: 'Not Found',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      );
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/3/feedback/write');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('预检查失败');
      expect(wrapper.text()).toContain('重试');
    });

    expect(wrapper.find('form').exists()).toBe(false);

    await wrapper.get('button').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.find('form').exists()).toBe(true);
      expect(wrapper.text()).not.toContain('预检查失败');
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(1, '/api/member/activities/3/feedback', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/3/feedback', expect.any(Object));
  });

  test('shows a feedback submit action without hiding the register action', async () => {
    mockFetchOnce({
      activityId: 3,
      title: '职工读书分享会',
      location: '职工书屋',
      startAt: '2026-04-08 19:00:00',
      signupStatus: 'open',
      capacity: 50,
      registeredCount: 1,
      registrationStatus: 'not_registered',
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: true,
      canSubmitFeedback: true,
      canResubmitFeedback: false
    });

    const { wrapper } = await renderRoute('/activities/3');

    await flushUi();

    expect(wrapper.text()).toContain('立即报名');
    expect(wrapper.text()).toContain('去反馈');
    expect(wrapper.find('a[href="/activities/3/feedback/write"]').exists()).toBe(true);
  });

  test('shows a feedback resubmit action without hiding the register action', async () => {
    mockFetchOnce({
      activityId: 3,
      title: '职工读书分享会',
      location: '职工书屋',
      startAt: '2026-04-08 19:00:00',
      signupStatus: 'open',
      capacity: 50,
      registeredCount: 1,
      registrationStatus: 'registered',
      signinStatus: 'signed_in',
      feedbackStatus: 'submitted',
      feedbackReviewStatus: 'rejected',
      canRegister: false,
      canSubmitFeedback: false,
      canResubmitFeedback: true
    });

    const { wrapper } = await renderRoute('/activities/3');

    await flushUi();

    expect(wrapper.text()).toContain('重新填报');
    expect(wrapper.find('a[href="/activities/3/feedback/write"]').exists()).toBe(true);
  });

  test('shows a view feedback action when feedback is submitted and not editable', async () => {
    mockFetchOnce({
      activityId: 3,
      title: '职工读书分享会',
      location: '职工书屋',
      startAt: '2026-04-08 19:00:00',
      signupStatus: 'open',
      capacity: 50,
      registeredCount: 1,
      registrationStatus: 'registered',
      signinStatus: 'signed_in',
      feedbackStatus: 'submitted',
      feedbackReviewStatus: 'approved',
      canRegister: false,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });

    const { wrapper } = await renderRoute('/activities/3');

    await flushUi();

    expect(wrapper.text()).toContain('查看反馈');
    expect(wrapper.find('a[href="/activities/3/feedback"]').exists()).toBe(true);
  });

  test('renders my activities card bodies as activity detail links', async () => {
    mockFetchOnce({
      items: [
        {
          activityId: 2,
          title: '首次反馈活动',
          location: '二楼会议室',
          startAt: '2026-04-05 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          actionCode: 'submit_feedback'
        },
        {
          activityId: 3,
          title: '重新填报活动',
          location: '三楼会议室',
          startAt: '2026-04-06 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'submitted',
          feedbackReviewStatus: 'rejected',
          actionCode: 'resubmit_feedback'
        },
        {
          activityId: 4,
          title: '反馈详情活动',
          location: '四楼会议室',
          startAt: '2026-04-07 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'submitted',
          feedbackReviewStatus: 'approved',
          actionCode: 'view_feedback'
        },
        {
          activityId: 5,
          title: '活动详情入口',
          location: '五楼会议室',
          startAt: '2026-04-08 14:00:00',
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          actionCode: 'view_registration'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 4
    });

    const { wrapper } = await renderRoute('/my-activities');

    await flushUi();

    expect(wrapper.find('a[href="/activities/2"]').text()).toContain('首次反馈活动');
    expect(wrapper.find('a[href="/activities/3"]').text()).toContain('重新填报活动');
    expect(wrapper.find('a[href="/activities/4"]').text()).toContain('反馈详情活动');
    expect(wrapper.find('a[href="/activities/5"]').text()).toContain('活动详情入口');
  });

  test('renders my activities action entries from action codes', async () => {
    mockFetchOnce({
      items: [
        {
          activityId: 2,
          title: '首次反馈活动',
          location: '二楼会议室',
          startAt: '2026-04-05 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          actionCode: 'submit_feedback'
        },
        {
          activityId: 3,
          title: '重新填报活动',
          location: '三楼会议室',
          startAt: '2026-04-06 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'submitted',
          feedbackReviewStatus: 'rejected',
          actionCode: 'resubmit_feedback'
        },
        {
          activityId: 4,
          title: '反馈详情活动',
          location: '四楼会议室',
          startAt: '2026-04-07 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'submitted',
          feedbackReviewStatus: 'approved',
          actionCode: 'view_feedback'
        },
        {
          activityId: 5,
          title: '活动详情入口',
          location: '五楼会议室',
          startAt: '2026-04-08 14:00:00',
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          actionCode: 'view_registration'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 4
    });

    const { wrapper } = await renderRoute('/my-activities');

    await flushUi();

    expect(wrapper.find('a[href="/activities/2/feedback/write"]').text()).toBe('去反馈');
    expect(wrapper.find('a[href="/activities/3/feedback/write"]').text()).toBe('重新填报');
    expect(wrapper.find('a[href="/activities/4/feedback"]').text()).toBe('查看反馈');

    const activityLinks = wrapper.findAll('a[href="/activities/5"]');

    expect(activityLinks.length).toBe(2);
    expect(activityLinks.some((link) => link.text().includes('活动详情入口'))).toBe(true);
    expect(activityLinks.some((link) => link.text() === '查看报名')).toBe(true);
  });

  test('shows an empty state when activity feedback is missing', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      createMockResponse(
        {
          message: 'Activity feedback not found'
        },
        {
          status: 404,
          statusText: 'Not Found',
          headers: {
            'content-type': 'application/json'
          }
        }
      )
    );

    const { wrapper } = await renderRoute('/activities/3/feedback');

    await flushUi();

    expect(wrapper.text()).toContain('暂无反馈');
    expect(wrapper.text()).toContain('当前活动还没有反馈记录。');
  });

  test('keeps the latest feedback detail when the activity id changes before the first request resolves', async () => {
    const firstDeferred = createDeferred();
    const secondDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockImplementationOnce(() => firstDeferred.promise)
      .mockImplementationOnce(() => secondDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3/feedback');

    await router.push('/activities/4/feedback');

    expect(wrapper.text()).toContain('正在加载');
    expect(wrapper.text()).not.toContain('旧活动反馈');

    secondDeferred.resolve(
      createJsonResponse({
        content: '新活动反馈内容。',
        feedbackId: 21,
        rejectReason: null,
        reviewStatus: 'approved',
        submittedAt: '2026-04-03 11:00:00'
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('新活动反馈内容。');
    });

    firstDeferred.resolve(
      createJsonResponse({
        content: '旧活动反馈内容。',
        feedbackId: 20,
        rejectReason: null,
        reviewStatus: 'pending',
        submittedAt: '2026-04-02 11:00:00'
      })
    );

    await flushUi();

    expect(fetchSpy).toHaveBeenNthCalledWith(1, '/api/member/activities/3/feedback', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/4/feedback', expect.any(Object));
    expect(wrapper.text()).toContain('新活动反馈内容。');
    expect(wrapper.text()).not.toContain('旧活动反馈内容。');
  });

  test('shows an error state when feedback loading fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('网络暂时不可用'));

    const { wrapper } = await renderRoute('/activities/3/feedback');

    await flushUi();

    expect(wrapper.text()).toContain('网络暂时不可用');
  });

  test('renders activity cards from the activities endpoint', async () => {
    const fetchSpy = mockFetchOnce({
      items: [
        {
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          startAt: '2026-04-08 19:00:00',
          signupStatus: 'open',
          capacity: 50,
          registeredCount: 1,
          currentUserRegistrationStatus: 'registered'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    });

    const { wrapper } = await renderRoute('/activities');

    await flushUi();

    expect(wrapper.text()).toContain('职工读书分享会');
    expect(wrapper.text()).toContain('职工书屋');
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/member/activities?page=1&pageSize=10&status=signup_open',
      expect.any(Object)
    );
  });

  test('renders my activities using feedback review precedence and backend action labels', async () => {
    mockFetchOnce({
      items: [
        {
          activityId: 2,
          title: '安全生产培训',
          location: '二楼会议室',
          startAt: '2026-04-05 14:00:00',
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'submitted',
          feedbackReviewStatus: 'rejected',
          actionCode: 'resubmit_feedback'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    });

    const { wrapper } = await renderRoute('/my-activities');

    await flushUi();

    expect(wrapper.text()).toContain('安全生产培训');
    expect(wrapper.text()).toContain('已驳回');
    expect(wrapper.text()).toContain('重新填报');
  });

  test('keeps the latest activity-list filter results when earlier requests resolve later', async () => {
    const initialDeferred = createDeferred();
    const upcomingDeferred = createDeferred();
    const finishedDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockImplementationOnce(() => initialDeferred.promise)
      .mockImplementationOnce(() => upcomingDeferred.promise)
      .mockImplementationOnce(() => finishedDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities');

    await findButtonByText(wrapper, '即将开始').trigger('click');
    await findButtonByText(wrapper, '已结束').trigger('click');

    finishedDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 9,
            title: '年度总结会',
            location: '报告厅',
            startAt: '2026-04-20 19:00:00',
            signupStatus: 'closed',
            capacity: 60,
            registeredCount: 60,
            currentUserRegistrationStatus: null
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('年度总结会');
    });

    upcomingDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 8,
            title: '五一观影活动',
            location: '工人文化宫',
            startAt: '2026-04-18 19:30:00',
            signupStatus: 'open',
            capacity: 80,
            registeredCount: 12,
            currentUserRegistrationStatus: null
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );
    initialDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 7,
            title: '最初活动',
            location: '老场馆',
            startAt: '2026-04-15 10:00:00',
            signupStatus: 'open',
            capacity: 20,
            registeredCount: 3,
            currentUserRegistrationStatus: null
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );

    await flushUi();

    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities?page=1&pageSize=10&status=upcoming', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(3, '/api/member/activities?page=1&pageSize=10&status=finished', expect.any(Object));
    expect(wrapper.text()).toContain('年度总结会');
    expect(wrapper.text()).not.toContain('五一观影活动');
    expect(wrapper.text()).not.toContain('最初活动');
  });

  test('keeps the latest my-activities filter results when earlier requests resolve later', async () => {
    const initialDeferred = createDeferred();
    const reviewDeferred = createDeferred();
    const approvedDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockImplementationOnce(() => initialDeferred.promise)
      .mockImplementationOnce(() => reviewDeferred.promise)
      .mockImplementationOnce(() => approvedDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/my-activities');

    await findButtonByText(wrapper, '待审核').trigger('click');
    await findButtonByText(wrapper, '已完成').trigger('click');

    approvedDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 6,
            title: '摄影采风',
            location: '滨江公园',
            startAt: '2026-04-12 09:00:00',
            registrationStatus: 'signed_in',
            signinStatus: 'signed_in',
            feedbackStatus: 'submitted',
            feedbackReviewStatus: 'approved',
            actionCode: 'view_feedback'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('摄影采风');
    });

    reviewDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 5,
            title: '安全培训复盘',
            location: '二楼会议室',
            startAt: '2026-04-11 14:00:00',
            registrationStatus: 'signed_in',
            signinStatus: 'signed_in',
            feedbackStatus: 'submitted',
            feedbackReviewStatus: 'pending',
            actionCode: 'view_feedback'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );
    initialDeferred.resolve(
      createJsonResponse({
        items: [
          {
            activityId: 4,
            title: '初始活动',
            location: '工会活动室',
            startAt: '2026-04-10 14:00:00',
            registrationStatus: 'registered',
            signinStatus: 'not_signed_in',
            feedbackStatus: 'not_submitted',
            feedbackReviewStatus: null,
            actionCode: 'view_registration'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );

    await flushUi();

    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/my-activities?page=1&pageSize=10&status=feedback_submitted', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(3, '/api/member/my-activities?page=1&pageSize=10&status=feedback_approved', expect.any(Object));
    expect(wrapper.text()).toContain('摄影采风');
    expect(wrapper.text()).not.toContain('安全培训复盘');
    expect(wrapper.text()).not.toContain('初始活动');
  });

  test('registers from the activity detail page and refreshes the detail', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          startAt: '2026-04-08 19:00:00',
          endAt: '2026-04-08 21:00:00',
          summary: '围绕年度主题书单进行阅读分享。',
          signupStatus: 'open',
          capacity: 50,
          registeredCount: 1,
          registrationStatus: 'not_registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: true,
          canSignin: false,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          registrationId: 8,
          userId: 2,
          registrationStatus: 'registered',
          pointsGranted: 5
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          startAt: '2026-04-08 19:00:00',
          endAt: '2026-04-08 21:00:00',
          summary: '围绕年度主题书单进行阅读分享。',
          signupStatus: 'open',
          capacity: 50,
          registeredCount: 2,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canSignin: false,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      );
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/3');

    await flushUi();

    expect(wrapper.text()).toContain('职工读书分享会');
    expect(wrapper.text()).toContain('立即报名');

    await wrapper.get('button').trigger('click');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/3/registrations', expect.any(Object));
      expect(fetchSpy).toHaveBeenCalledTimes(3);
      expect(wrapper.text()).toContain('已报名');
    });
  });

  test('shows signin and cancel actions for registered members who have not signed in', async () => {
    mockFetchOnce({
      activityId: 2,
      title: '安全生产培训',
      summary: '提升安全意识。',
      location: '培训教室',
      startAt: '2026-03-15 14:00:00',
      endAt: '2026-03-15 16:00:00',
      signupStatus: 'closed',
      capacity: 40,
      registeredCount: 30,
      registrationStatus: 'registered',
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: true,
      canSignin: true,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });

    const { wrapper } = await renderRoute('/activities/2');

    await flushUi();

    expect(wrapper.text()).toContain('去签到');
    expect(wrapper.text()).toContain('取消报名');
    expect(wrapper.text()).not.toContain('立即报名');
  });

  test('cancels registration from the activity detail page and refreshes detail in place', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 1,
          title: '春季健步行',
          summary: '春季户外健步活动。',
          location: '滨江公园',
          startAt: '2026-03-10 09:00:00',
          endAt: '2026-03-10 12:00:00',
          signupStatus: 'closed',
          capacity: 100,
          registeredCount: 4,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 1,
          registrationId: 4,
          registrationStatus: 'cancelled'
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 1,
          title: '春季健步行',
          summary: '春季户外健步活动。',
          location: '滨江公园',
          startAt: '2026-03-10 09:00:00',
          endAt: '2026-03-10 12:00:00',
          signupStatus: 'closed',
          capacity: 100,
          registeredCount: 3,
          registrationStatus: 'not_registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: false,
          canSignin: false,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      );
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/1');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('取消报名');
    });

    await findButtonByText(wrapper, '取消报名').trigger('click');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(
        2,
        '/api/member/activities/1/registrations',
        expect.objectContaining({
          method: 'DELETE'
        })
      );
      expect(fetchSpy).toHaveBeenNthCalledWith(3, '/api/member/activities/1', expect.any(Object));
      expect(wrapper.text()).not.toContain('取消报名');
    });
  });

  test('navigates to signin result page after successful signin submission', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          signinRecordId: 4,
          signinMethod: 'qr',
          registrationStatus: 'signed_in',
          pointsGranted: 10
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: false,
          canSignin: false,
          canSubmitFeedback: true,
          canResubmitFeedback: false
        })
      );

    const { wrapper, router } = await renderRoute('/activities/2');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('去签到');
    });

    await findButtonByText(wrapper, '去签到').trigger('click');
    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe('/activities/2/signin-scan');
      expect(wrapper.find('input[name="qrCode"]').exists()).toBe(true);
    });
    await wrapper.get('input[name="qrCode"]').setValue('SAFETY_TRAINING_SIGNIN');
    await findButtonByText(wrapper, '提交签到').trigger('click');

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toContain('/activities/2/signin-result');
      expect(router.currentRoute.value.fullPath).toContain('status=success');
      expect(router.currentRoute.value.fullPath).toContain('pointsGranted=10');
    });
  });

  test('navigates to signin result page after failed signin submission', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockRejectedValueOnce(
        Object.assign(new Error('Request failed with status 400 Bad Request: 签到码无效'), {
          details: {
            message: '签到码无效'
          },
          status: 400,
          statusText: 'Bad Request'
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      );

    const { wrapper, router } = await renderRoute('/activities/2');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('去签到');
    });

    await findButtonByText(wrapper, '去签到').trigger('click');
    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe('/activities/2/signin-scan');
      expect(wrapper.find('input[name="qrCode"]').exists()).toBe(true);
    });
    await wrapper.get('input[name="qrCode"]').setValue('INVALID_SIGNIN_CODE');
    await findButtonByText(wrapper, '提交签到').trigger('click');

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toContain('/activities/2/signin-result');
      expect(router.currentRoute.value.fullPath).toContain('status=error');
      expect(decodeURIComponent(router.currentRoute.value.fullPath)).toContain('message=签到码无效');
    });
  });

  test('navigates to the standalone signin scan page from activity detail', async () => {
    mockFetchSequence({
      activityId: 2,
      title: '安全生产培训',
      summary: '提升安全意识。',
      location: '培训教室',
      startAt: '2026-03-15 14:00:00',
      endAt: '2026-03-15 16:00:00',
      signupStatus: 'closed',
      capacity: 40,
      registeredCount: 30,
      registrationStatus: 'registered',
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: true,
      canSignin: true,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });

    const { wrapper, router } = await renderRoute('/activities/2');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('去签到');
    });

    await findButtonByText(wrapper, '去签到').trigger('click');
    await flushUi();

    expect(router.currentRoute.value.fullPath).toBe('/activities/2/signin-scan');
  });

  test('submits fallback signin code from the standalone signin scan page', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          signinRecordId: 4,
          signinMethod: 'qr',
          registrationStatus: 'signed_in',
          pointsGranted: 10
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'signed_in',
          signinStatus: 'signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: false,
          canSignin: false,
          canSubmitFeedback: true,
          canResubmitFeedback: false
        })
      );

    const { wrapper, router } = await renderRoute('/activities/2/signin-scan');

    expect(wrapper.text()).toContain('扫码签到');
    await vi.waitFor(() => {
      expect(wrapper.find('input[name="qrCode"]').exists()).toBe(true);
    });
    await wrapper.get('input[name="qrCode"]').setValue('SAFETY_TRAINING_SIGNIN');
    await findButtonByText(wrapper, '提交签到').trigger('click');

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toContain('/activities/2/signin-result');
      expect(router.currentRoute.value.fullPath).toContain('status=success');
    });
  });

  test('reloads the standalone signin scan page when the activity route param changes', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 1,
          title: '职工读书分享会',
          summary: '围绕主题书单交流。',
          location: '职工书屋',
          startAt: '2026-03-18 19:00:00',
          endAt: '2026-03-18 21:00:00',
          signupStatus: 'closed',
          capacity: 30,
          registeredCount: 20,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      );

    const { wrapper, router } = await renderRoute('/activities/2/signin-scan');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('培训教室');
    });

    await router.push('/activities/1/signin-scan');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('职工书屋');
    });

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/member/activities/1',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '2'
        })
      })
    );
  });

  test('reloads the standalone signin scan page when the selected user changes', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '提升安全意识。',
          location: '培训教室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 2,
          title: '安全生产培训',
          summary: '管理员代看详情。',
          location: '线上会议室',
          startAt: '2026-03-15 14:00:00',
          endAt: '2026-03-15 16:00:00',
          signupStatus: 'closed',
          capacity: 40,
          registeredCount: 30,
          registrationStatus: 'registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: false,
          canCancelRegistration: true,
          canSignin: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      );

    const { wrapper } = await renderRoute('/activities/2/signin-scan', { userId: '2' });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('培训教室');
    });

    session.setUserId('1');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('线上会议室');
    });

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/member/activities/2',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
  });

  test('renders signin result success state', async () => {
    mockFetchSequence({
      activityId: 2,
      title: '安全生产培训',
      summary: '提升安全意识。',
      location: '培训教室',
      startAt: '2026-03-15 14:00:00',
      endAt: '2026-03-15 16:00:00',
      signupStatus: 'closed',
      capacity: 40,
      registeredCount: 30,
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

    const { wrapper } = await renderRoute(
      '/activities/2/signin-result?status=success&message=%E7%AD%BE%E5%88%B0%E6%88%90%E5%8A%9F&pointsGranted=10'
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('签到成功');
      expect(wrapper.text()).toContain('获得积分 10');
      expect(wrapper.text()).toContain('安全生产培训');
    });

    expect(wrapper.find('a[href="/activities/2"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-activities"]').exists()).toBe(true);
  });

  test('renders signin result failure state', async () => {
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Activity not found'));

    const { wrapper } = await renderRoute(
      '/activities/2/signin-result?status=error&message=%E7%AD%BE%E5%88%B0%E7%A0%81%E6%97%A0%E6%95%88'
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('签到失败');
      expect(wrapper.text()).toContain('签到码无效');
      expect(wrapper.text()).toContain('Activity not found');
    });

    expect(wrapper.find('a[href="/activities/2"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-activities"]').exists()).toBe(false);
  });

  test('renders signin result success state when granted points are zero', async () => {
    mockFetchOnce({
      activityId: 2,
      title: '安全生产培训',
      summary: '提升安全意识。',
      location: '培训教室',
      startAt: '2026-03-15 14:00:00',
      endAt: '2026-03-15 16:00:00',
      signupStatus: 'closed',
      capacity: 40,
      registeredCount: 30,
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

    const { wrapper } = await renderRoute(
      '/activities/2/signin-result?status=success&message=%E7%AD%BE%E5%88%B0%E5%AE%8C%E6%88%90&pointsGranted=0'
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('签到成功');
      expect(wrapper.text()).toContain('获得积分 0');
    });
  });

  test('handles direct signin result access without query parameters with a fallback error state', async () => {
    mockFetchOnce({
      activityId: 2,
      title: '安全生产培训',
      summary: '提升安全意识。',
      location: '培训教室',
      startAt: '2026-03-15 14:00:00',
      endAt: '2026-03-15 16:00:00',
      signupStatus: 'closed',
      capacity: 40,
      registeredCount: 30,
      registrationStatus: 'registered',
      signinStatus: 'not_signed_in',
      feedbackStatus: 'not_submitted',
      feedbackReviewStatus: null,
      canRegister: false,
      canCancelRegistration: true,
      canSignin: true,
      canSubmitFeedback: false,
      canResubmitFeedback: false
    });

    const { wrapper } = await renderRoute('/activities/2/signin-result');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('签到失败');
      expect(wrapper.text()).toContain('请返回活动详情重试。');
      expect(wrapper.text()).toContain('安全生产培训');
    });
  });

  test('refetches activity detail when the route activity id changes within the spa', async () => {
    const fetchSpy = mockFetchSequence(
      {
        activityId: 3,
        title: '职工读书分享会',
        location: '职工书屋',
        startAt: '2026-04-08 19:00:00',
        signupStatus: 'open',
        capacity: 50,
        registeredCount: 1,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      },
      {
        activityId: 4,
        title: '职工观影活动',
        location: '工人文化宫',
        startAt: '2026-04-10 19:30:00',
        signupStatus: 'open',
        capacity: 80,
        registeredCount: 12,
        registrationStatus: 'not_registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      }
    );

    const { router, wrapper } = await renderRoute('/activities/3');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('职工读书分享会');
    });

    await router.push('/activities/4');

    expect(wrapper.text()).toContain('正在加载');
    expect(wrapper.text()).not.toContain('职工读书分享会');
    expect(wrapper.find('button').exists()).toBe(false);

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/4', expect.any(Object));
      expect(wrapper.text()).toContain('职工观影活动');
    });
  });

  test('keeps the latest activity detail when an earlier route request resolves later', async () => {
    const firstDeferred = createDeferred();
    const secondDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockImplementationOnce(() => firstDeferred.promise)
      .mockImplementationOnce(() => secondDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3');

    await router.push('/activities/4');

    expect(wrapper.text()).toContain('正在加载');
    expect(wrapper.text()).not.toContain('职工读书分享会');
    expect(wrapper.find('button').exists()).toBe(false);

    secondDeferred.resolve(
      createJsonResponse({
        activityId: 4,
        title: '职工观影活动',
        location: '工人文化宫',
        startAt: '2026-04-10 19:30:00',
        signupStatus: 'open',
        capacity: 80,
        registeredCount: 12,
        registrationStatus: 'not_registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('职工观影活动');
    });

    firstDeferred.resolve(
      createJsonResponse({
        activityId: 3,
        title: '职工读书分享会',
        location: '职工书屋',
        startAt: '2026-04-08 19:00:00',
        signupStatus: 'open',
        capacity: 50,
        registeredCount: 1,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    );

    await flushUi();

    expect(fetchSpy).toHaveBeenNthCalledWith(1, '/api/member/activities/3', expect.any(Object));
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/member/activities/4', expect.any(Object));
    expect(wrapper.text()).toContain('职工观影活动');
    expect(wrapper.text()).not.toContain('职工读书分享会');
  });

  test('keeps the latest activity detail when register refresh overlaps a route change', async () => {
    const registerDeferred = createDeferred();
    const routeChangeDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          startAt: '2026-04-08 19:00:00',
          signupStatus: 'open',
          capacity: 50,
          registeredCount: 1,
          registrationStatus: 'not_registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockImplementationOnce(() => registerDeferred.promise)
      .mockImplementationOnce(() => routeChangeDeferred.promise);
    globalThis.fetch = fetchSpy;

    const { router, wrapper } = await renderRoute('/activities/3');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('立即报名');
    });

    await wrapper.get('button').trigger('click');
    await router.push('/activities/4');

    expect(wrapper.text()).toContain('正在加载');
    expect(wrapper.text()).not.toContain('职工读书分享会');
    expect(wrapper.find('button').exists()).toBe(false);

    routeChangeDeferred.resolve(
      createJsonResponse({
        activityId: 4,
        title: '职工观影活动',
        location: '工人文化宫',
        startAt: '2026-04-10 19:30:00',
        signupStatus: 'open',
        capacity: 80,
        registeredCount: 12,
        registrationStatus: 'not_registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('职工观影活动');
    });

    registerDeferred.resolve(
      createJsonResponse({
        activityId: 3,
        registrationId: 8,
        userId: 2,
        registrationStatus: 'registered',
        pointsGranted: 5
      })
    );

    await flushUi();

    expect(fetchSpy).toHaveBeenNthCalledWith(3, '/api/member/activities/4', expect.any(Object));
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(wrapper.text()).toContain('职工观影活动');
    expect(wrapper.text()).not.toContain('职工读书分享会');
  });

  test('prevents duplicate register submits and surfaces register failures', async () => {
    const registerDeferred = createDeferred();
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          startAt: '2026-04-08 19:00:00',
          signupStatus: 'open',
          capacity: 50,
          registeredCount: 1,
          registrationStatus: 'not_registered',
          signinStatus: 'not_signed_in',
          feedbackStatus: 'not_submitted',
          feedbackReviewStatus: null,
          canRegister: true,
          canSubmitFeedback: false,
          canResubmitFeedback: false
        })
      )
      .mockImplementationOnce(() => registerDeferred.promise)
      .mockResolvedValueOnce(
        createMockResponse(
          {
            message: '报名已截止'
          },
          {
            status: 400,
            statusText: 'Bad Request',
            headers: {
              'content-type': 'application/json'
            }
          }
        )
      );
    globalThis.fetch = fetchSpy;

    const { wrapper } = await renderRoute('/activities/3');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('立即报名');
    });

    const button = wrapper.get('button');
    await button.trigger('click');
    await button.trigger('click');

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(wrapper.get('button').attributes('disabled')).toBeDefined();

    registerDeferred.reject(
      Object.assign(new Error('报名失败'), {
        details: { message: '报名已截止' },
        status: 400,
        statusText: 'Bad Request'
      })
    );

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('报名失败');
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(wrapper.get('button').attributes('disabled')).toBeUndefined();
    });
  });
});
