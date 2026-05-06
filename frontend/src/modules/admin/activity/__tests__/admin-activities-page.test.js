import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { createAdminApi } from '../../../../api/admin.js';
import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import { createJsonResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;

async function flushUi() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

function createDeferred() {
  let resolve;

  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return {
    promise,
    resolve
  };
}

async function renderRoute(path, { userId = '1' } = {}) {
  window.history.replaceState(null, '', path);
  session.setUserId(userId);

  const router = createAppRouter({ session });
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

  router.start();
  await router.isReady();
  await flushUi();
  await flushUi();

  return { router, wrapper };
}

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

test('loads admin activities for admin user with filters, loading state, and formatted status', async () => {
  const deferred = createDeferred();
  const fetchSpy = vi.fn().mockReturnValueOnce(deferred.promise);
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/activities', { userId: '1' });

  expect(wrapper.text()).toContain('加载中');
  expect(wrapper.text()).not.toContain('暂无活动');
  expect(wrapper.text()).toContain('全部状态');
  expect(wrapper.text()).toContain('全部报名');
  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/admin/activities?page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );

  deferred.resolve(
    createJsonResponse({
      items: [
        {
          activityId: 1,
          capacity: 100,
          location: '滨江步道',
          registeredCount: 36,
          signupStatus: 'closed',
          status: 'finished',
          title: '春季健步走活动'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('春季健步走活动');
  expect(wrapper.text()).toContain('已结束');
  expect(wrapper.text()).toContain('报名关闭');
  expect(wrapper.text()).not.toContain('finished');
  expect(wrapper.text()).not.toContain('closed');
});

test('shows feedback management links for each admin activity', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      items: [
        {
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          registeredCount: 8,
          capacity: 50,
          status: 'ongoing',
          signupStatus: 'open'
        },
        {
          activityId: 4,
          title: '职工电影沙龙',
          location: '多功能厅',
          registeredCount: 12,
          capacity: 30,
          status: 'upcoming',
          signupStatus: 'closed'
        }
      ]
    })
  );

  const { wrapper } = await renderRoute('/admin/activities', { userId: '1' });
  const firstFeedbackLink = wrapper.find('a[href="/admin/activities/3/feedbacks"]');
  const secondFeedbackLink = wrapper.find('a[href="/admin/activities/4/feedbacks"]');

  expect(wrapper.text()).toContain('反馈管理');
  expect(firstFeedbackLink.exists()).toBe(true);
  expect(secondFeedbackLink.exists()).toBe(true);
});

test('requests admin activity detail, registrations and signins through dedicated endpoints', async () => {
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse({}))
    .mockResolvedValueOnce(createJsonResponse({}))
    .mockResolvedValueOnce(createJsonResponse({}));
  const api = createAdminApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '1'
  });

  await api.getActivityDetail(3);
  await api.getActivityRegistrations(3, { page: 1, pageSize: 20 });
  await api.getActivitySignins(3, { page: 1, pageSize: 20 });

  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    'http://localhost:3000/api/admin/activities/3',
    expect.any(Object)
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    'http://localhost:3000/api/admin/activities/3/registrations?page=1&pageSize=20',
    expect.any(Object)
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    'http://localhost:3000/api/admin/activities/3/signins?page=1&pageSize=20',
    expect.any(Object)
  );
});

test('redirects a member away from the new admin activity routes', async () => {
  let result = await renderRoute('/admin/activities/create', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/edit', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/registrations', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/signins', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');
});

test('renders activity create page and submits normalized payload', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      activityId: 8,
      title: '新职工观影会',
      status: 'draft',
      signupStatus: 'not_started',
      feedbackEnabled: false
    })
  );

  const { wrapper, router } = await renderRoute('/admin/activities/create', { userId: '1' });

  await wrapper.find('input[name="title"]').setValue('新职工观影会');
  await wrapper.find('textarea[name="summary"]').setValue('工会观影活动');
  await wrapper.find('textarea[name="content"]').setValue('集中观影与交流');
  await wrapper.find('input[name="location"]').setValue('职工活动室');
  await wrapper.find('input[name="coverFileId"]').setValue('8');
  await wrapper.find('input[name="galleryFileIds"]').setValue('9, 10');
  await wrapper.find('input[name="startAt"]').setValue('2026-05-01 14:00:00');
  await wrapper.find('input[name="endAt"]').setValue('2026-05-01 16:00:00');
  await wrapper.find('input[name="signupStartAt"]').setValue('2026-04-20 09:00:00');
  await wrapper.find('input[name="signupEndAt"]').setValue('2026-04-28 18:00:00');
  await wrapper.find('input[name="capacity"]').setValue('80');
  await wrapper.find('input[name="feedbackEnabled"][value="false"]').setChecked();
  await wrapper.find('input[name="publishNow"][value="false"]').setChecked();
  await wrapper.find('form').trigger('submit.prevent');
  await flushUi();

  expect(globalThis.fetch).toHaveBeenCalledWith(
    '/api/admin/activities',
    expect.objectContaining({
      body: JSON.stringify({
        title: '新职工观影会',
        summary: '工会观影活动',
        content: '集中观影与交流',
        location: '职工活动室',
        coverFileId: 8,
        galleryFileIds: [9, 10],
        startAt: '2026-05-01 14:00:00',
        endAt: '2026-05-01 16:00:00',
        signupStartAt: '2026-04-20 09:00:00',
        signupEndAt: '2026-04-28 18:00:00',
        capacity: 80,
        feedbackEnabled: false,
        publishNow: false
      }),
      method: 'POST'
    })
  );
  expect(router.currentRoute.value.fullPath).toBe('/admin/activities');
});

test('loads activity detail on the edit page and updates activity', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 3,
        title: '职工读书分享会',
        summary: '原摘要',
        content: '原内容',
        location: '职工书屋',
        coverFileId: 3,
        galleryFileIds: [2],
        startAt: '2026-04-09 19:00:00',
        endAt: '2026-04-09 21:00:00',
        signupStartAt: '2026-03-25 09:00:00',
        signupEndAt: '2026-04-08 18:00:00',
        capacity: 50,
        feedbackEnabled: true,
        feedbackStartAt: '2026-04-09 21:00:00',
        feedbackEndAt: '2026-04-20 23:59:59',
        status: 'published',
        signupStatus: 'open'
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 3,
        title: '职工读书分享会升级版',
        status: 'published',
        signupStatus: 'open',
        feedbackEnabled: true
      })
    );

  const { wrapper } = await renderRoute('/admin/activities/3/edit', { userId: '1' });

  expect(wrapper.find('input[name="title"]').element.value).toBe('职工读书分享会');

  await wrapper.find('input[name="title"]').setValue('职工读书分享会升级版');
  await wrapper.find('form').trigger('submit.prevent');
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/activities/3',
    expect.objectContaining({
      method: 'PUT'
    })
  );
});

test('blocks submit when gallery file ids contain invalid values', async () => {
  globalThis.fetch = vi.fn();

  const { wrapper } = await renderRoute('/admin/activities/create', { userId: '1' });

  await wrapper.find('input[name="title"]').setValue('非法图集示例');
  await wrapper.find('input[name="galleryFileIds"]').setValue('2, abc');
  await wrapper.find('form').trigger('submit.prevent');
  await flushUi();

  expect(wrapper.text()).toContain('图集文件 ID 必须是正整数');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('shows create, edit, registration, signin and feedback links on admin activities page', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      items: [
        {
          activityId: 3,
          title: '职工读书分享会',
          location: '职工书屋',
          registeredCount: 8,
          capacity: 50,
          status: 'ongoing',
          signupStatus: 'open'
        }
      ]
    })
  );

  const { wrapper } = await renderRoute('/admin/activities', { userId: '1' });

  expect(wrapper.find('a[href="/admin/activities/create"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/edit"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/registrations"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/signins"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/feedbacks"]').exists()).toBe(true);
});

test('renders registration list page with member progress fields', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      items: [
        {
          registrationId: 1,
          userId: 2,
          userName: '张三',
          mobile: '13900000002',
          departmentName: '办公室',
          registrationStatus: 'signed_in',
          registeredAt: '2026-03-01 10:00:00',
          signinStatus: 'success',
          signinAt: '2026-03-10 09:01:00',
          feedbackStatus: 'approved'
        }
      ],
      page: 1,
      pageSize: 20,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/admin/activities/1/registrations', { userId: '1' });

  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('13900000002');
  expect(wrapper.text()).toContain('已签到');
  expect(wrapper.text()).toContain('已通过');
});

test('exports registration list from the current registration query', async () => {
  const fileBlob = new Blob(['xlsx-content'], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {});

  globalThis.URL.createObjectURL = vi.fn(() => 'blob:registrations');
  globalThis.URL.revokeObjectURL = vi.fn();
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            registrationId: 1,
            userId: 2,
            userName: '张三',
            mobile: '13900000002',
            identityCard: '310101199001010022',
            departmentName: '办公室',
            registrationStatus: 'registered',
            registeredAt: '2026-03-01 10:00:00',
            signinStatus: 'not_signed_in',
            feedbackStatus: 'not_submitted'
          }
        ],
        page: 1,
        pageSize: 20,
        total: 1
      })
    )
    .mockResolvedValueOnce(
      createBlobResponse(fileBlob, {
        headers: {
          'content-disposition':
            "attachment; filename=\"registrations.xlsx\"; filename*=UTF-8''%E6%98%A5%E5%AD%A3%E5%81%A5%E6%AD%A5%E8%A1%8C-%E6%8A%A5%E5%90%8D%E5%90%8D%E5%8D%95-202604011011.xlsx"
        }
      })
    );

  const { wrapper } = await renderRoute('/admin/activities/1/registrations', { userId: '1' });

  await wrapper.get('button').trigger('click');
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/activities/1/registrations/export?page=1&pageSize=20',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );
  expect(clickSpy).toHaveBeenCalledTimes(1);
  expect(globalThis.URL.createObjectURL).toHaveBeenCalledWith(fileBlob);
});

test('renders signin list page with signin method and empty state', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0
    })
  );

  const { wrapper } = await renderRoute('/admin/activities/1/signins', { userId: '1' });

  expect(wrapper.text()).toContain('暂无签到记录');
});

function createBlobResponse(blob, { status = 200, statusText = '', headers = {} } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: new Headers(headers),
    async blob() {
      return blob;
    }
  };
}
