import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import { createJsonResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

async function renderRoute(path, { userId = '1' } = {}) {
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
  await flushUi();

  return { router, wrapper };
}

beforeEach(() => {
  localStorage.clear();
  session.setUserId('1');
  window.history.replaceState(null, '', '/admin/activities');
  globalThis.fetch = vi.fn();
});

afterEach(() => {
  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;
  vi.restoreAllMocks();
});

describe('admin activity feedbacks page', () => {
  test('loads activity feedbacks and renders feedback rows', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      createJsonResponse({
        items: [
          {
            feedbackId: 3,
            userId: 3,
            userName: '李四',
            departmentName: '生产部',
            revisionNo: 2,
            reviewStatus: 'pending',
            submittedAt: '2026-04-01 11:00:00',
            rejectReason: null,
            pointsGrantStatus: 'granted',
            pointsReversalStatus: 'not_reversed'
          }
        ]
      })
    );

    const { wrapper } = await renderRoute('/admin/activities/1/feedbacks', { userId: '1' });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/admin/activities/1/feedbacks?page=1&pageSize=10',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
    expect(wrapper.text()).toContain('李四');
    expect(wrapper.text()).toContain('待审核');
    expect(wrapper.find('a[href="/admin/feedbacks/3"]').exists()).toBe(true);
  });

  test('reloads activity feedbacks when review status filter changes', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(createJsonResponse({ items: [] }))
      .mockResolvedValueOnce(createJsonResponse({ items: [] }));

    const { wrapper } = await renderRoute('/admin/activities/1/feedbacks', { userId: '1' });
    const filterButton = wrapper.findAll('button').find((button) => button.text() === '已驳回');

    await filterButton.trigger('click');

    expect(globalThis.fetch).toHaveBeenLastCalledWith(
      '/api/admin/activities/1/feedbacks?page=1&pageSize=10&reviewStatus=rejected',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
  });

  test('resets review status filter when switching activities', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(createJsonResponse({ items: [] }))
      .mockResolvedValueOnce(createJsonResponse({ items: [] }))
      .mockResolvedValueOnce(createJsonResponse({ items: [] }));

    const { router, wrapper } = await renderRoute('/admin/activities/1/feedbacks', { userId: '1' });
    const rejectedFilter = wrapper.findAll('button').find((button) => button.text() === '已驳回');

    await rejectedFilter.trigger('click');

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/admin/activities/1/feedbacks?page=1&pageSize=10&reviewStatus=rejected',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );

    await router.push('/admin/activities/2/feedbacks');

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/admin/activities/2/feedbacks?page=1&pageSize=10',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
  });

  test('renders empty state for empty activity feedbacks', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));

    const { wrapper } = await renderRoute('/admin/activities/1/feedbacks', { userId: '1' });

    expect(wrapper.text()).toContain('暂无反馈');
  });
});

describe('admin feedback detail page', () => {
  test('loads feedback detail and shows approve and reject actions for pending feedback', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      createJsonResponse({
        feedbackId: 3,
        activity: {
          activityId: 1,
          title: '安全生产培训'
        },
        member: {
          userId: 3,
          name: '李四',
          departmentName: '生产部'
        },
        content: '现场讲解清楚，收获很大。',
        images: [
          {
            fileId: 8,
            url: '/uploads/feedback/member02-photo-2.jpg'
          }
        ],
        videos: [],
        reviewStatus: 'pending',
        rejectReason: null,
        submittedAt: '2026-04-01 11:00:00',
        revisionNo: 2,
        resubmitFromId: 2,
        pointsGrantRecord: {
          points: 20,
          createdAt: '2026-04-01 11:01:00'
        },
        pointsReversalRecord: null,
        reviewLogs: [
          {
            reviewLogId: 1,
            actionType: 'reject',
            reason: '内容过于笼统，请补充现场细节。',
            operatorId: 1,
            operatorName: '系统管理员',
            createdAt: '2026-04-01 11:00:00'
          }
        ]
      })
    );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/admin/feedbacks/3',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
    expect(wrapper.text()).toContain('现场讲解清楚，收获很大。');
    expect(wrapper.text()).toContain('李四');
    expect(wrapper.text()).toContain('通过');
    expect(wrapper.text()).toContain('提交驳回');
    expect(wrapper.text()).toContain('驳回：内容过于笼统，请补充现场细节。');
    const image = wrapper.find('img[src="/uploads/feedback/member02-photo-2.jpg"]');
    expect(image.exists()).toBe(true);
    expect(image.attributes('alt')).toBe('反馈图片 1');
  });

  test('shows validation when rejecting pending feedback without a reason', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      createJsonResponse({
        feedbackId: 3,
        activity: { activityId: 1, title: '安全生产培训' },
        member: { userId: 3, name: '李四', departmentName: '生产部' },
        content: '反馈内容',
        images: [],
        videos: [],
        reviewStatus: 'pending',
        rejectReason: null,
        submittedAt: '2026-04-01 11:00:00',
        revisionNo: 2,
        resubmitFromId: null,
        pointsGrantRecord: null,
        pointsReversalRecord: null,
        reviewLogs: []
      })
    );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const rejectButton = wrapper.findAll('button').find((button) => button.text() === '提交驳回');

    await rejectButton.trigger('click');

    expect(wrapper.text()).toContain('请填写驳回原因');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test('approves pending feedback and reloads detail', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'pending',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      )
      .mockResolvedValueOnce(createJsonResponse({ feedbackId: 3, reviewStatus: 'approved' }))
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'approved',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');

    await approveButton.trigger('click');
    for (let index = 0; index < 20; index += 1) {
      if (wrapper.text().includes('已通过') && wrapper.text().includes('刷新失败')) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 0));
      await flushUi();
    }
    await flushUi();
    await flushUi();

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/admin/feedbacks/3/approve',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        }),
        method: 'POST'
      })
    );
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/admin/feedbacks/3',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
    expect(wrapper.text()).toContain('已通过');
  });

  test('rejects pending feedback and reloads detail', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'pending',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      )
      .mockResolvedValueOnce(createJsonResponse({ feedbackId: 3, reviewStatus: 'rejected' }))
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'rejected',
          rejectReason: '请补充更具体的现场内容',
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: {
            points: -20,
            createdAt: '2026-04-01 12:00:00'
          },
          reviewLogs: []
        })
      );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const textarea = wrapper.find('textarea');
    const rejectButton = wrapper.findAll('button').find((button) => button.text() === '提交驳回');

    await textarea.setValue('请补充更具体的现场内容');
    await rejectButton.trigger('click');
    await flushUi();
    await flushUi();
    await flushUi();
    await flushUi();

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/admin/feedbacks/3/reject',
      expect.objectContaining({
        body: JSON.stringify({
          reason: '请补充更具体的现场内容'
        }),
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'x-user-id': '1'
        }),
        method: 'POST'
      })
    );
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/admin/feedbacks/3',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
    expect(wrapper.text()).toContain('已驳回');
  });

  test('commits approved status when reload fails after approve', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'pending',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      )
      .mockResolvedValueOnce(createJsonResponse({ feedbackId: 3, reviewStatus: 'approved' }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: '刷新失败' }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json'
          }
        })
      );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');

    await approveButton.trigger('click');
    for (let index = 0; index < 20; index += 1) {
      if (wrapper.text().includes('已通过') && wrapper.text().includes('刷新失败')) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 0));
      await flushUi();
    }
    await flushUi();
    await flushUi();

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/admin/feedbacks/3/approve',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        }),
        method: 'POST'
      })
    );
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/admin/feedbacks/3',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-user-id': '1'
        })
      })
    );
    const detailComponent = wrapper.findComponent({ name: 'AdminFeedbackDetailPage' });

    expect(detailComponent.text()).toContain('反馈内容');
    expect(detailComponent.text()).toContain('已通过');
    expect(detailComponent.text()).toContain('刷新失败');
    expect(detailComponent.findAll('button').map((button) => button.text())).not.toContain('通过');
    expect(detailComponent.findAll('button').map((button) => button.text())).not.toContain('提交驳回');
  });

  test('keeps loaded detail visible when approve or reject actions fail', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'pending',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: '审核失败' }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json'
          }
        })
      );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');

    await approveButton.trigger('click');
    await flushUi();
    await flushUi();
    await flushUi();
    await flushUi();

    expect(wrapper.text()).toContain('反馈内容');
    expect(wrapper.text()).toContain('审核失败');
  });

  test('keeps loaded detail visible when reject action fails', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({
          feedbackId: 3,
          activity: { activityId: 1, title: '安全生产培训' },
          member: { userId: 3, name: '李四', departmentName: '生产部' },
          content: '反馈内容',
          images: [],
          videos: [],
          reviewStatus: 'pending',
          rejectReason: null,
          submittedAt: '2026-04-01 11:00:00',
          revisionNo: 2,
          resubmitFromId: null,
          pointsGrantRecord: null,
          pointsReversalRecord: null,
          reviewLogs: []
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: '审核失败' }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json'
          }
        })
      );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });
    const textarea = wrapper.find('textarea');
    const rejectButton = wrapper.findAll('button').find((button) => button.text() === '提交驳回');

    await textarea.setValue('请补充更具体的现场内容');
    await rejectButton.trigger('click');
    await flushUi();
    await flushUi();
    await flushUi();
    await flushUi();

    expect(wrapper.text()).toContain('反馈内容');
    expect(wrapper.text()).toContain('审核失败');
  });
});
