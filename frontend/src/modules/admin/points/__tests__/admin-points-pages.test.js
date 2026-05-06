import { afterEach, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';

import { createAdminApi } from '../../../../api/admin.js';
import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import { createJsonResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

function findRuleCard(wrapper, ruleCode) {
  return wrapper.find(`[data-testid="points-rule-card-${ruleCode}"]`);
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

afterEach(() => {
  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;
  vi.restoreAllMocks();
});

test('lists admin points rules through the rules endpoint', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
  const api = createAdminApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '1'
  });

  await api.getPointsRules();

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/admin/points/rules',
    expect.any(Object)
  );
});

test('updates a points rule through the rule update endpoint', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ ruleCode: 'activity_feedback' }));
  const api = createAdminApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '1'
  });

  await api.updatePointsRule('activity_feedback', {
    dailyLimit: 2,
    effectiveFrom: '2026-04-01 00:00:00',
    effectiveTo: null,
    points: 20,
    status: 'enabled'
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/admin/points/rules/activity_feedback',
    expect.objectContaining({
      body: JSON.stringify({
        dailyLimit: 2,
        effectiveFrom: '2026-04-01 00:00:00',
        effectiveTo: null,
        points: 20,
        status: 'enabled'
      }),
      method: 'PUT'
    })
  );
});

test('queries admin points ledger through the ledger endpoint', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
  const api = createAdminApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '1'
  });

  await api.getPointsLedger({
    bizType: 'activity_feedback_reversal',
    dateFrom: '2026-04-01',
    dateTo: '2026-04-07',
    page: 1,
    pageSize: 10,
    userId: '3'
  });

  const [requestUrl, requestOptions] = fetchSpy.mock.calls[0];
  const parsedUrl = new URL(requestUrl);

  expect(parsedUrl.origin).toBe('http://localhost:3000');
  expect(parsedUrl.pathname).toBe('/api/admin/points/ledger');
  expect(parsedUrl.searchParams.get('bizType')).toBe('activity_feedback_reversal');
  expect(parsedUrl.searchParams.get('dateFrom')).toBe('2026-04-01');
  expect(parsedUrl.searchParams.get('dateTo')).toBe('2026-04-07');
  expect(parsedUrl.searchParams.get('page')).toBe('1');
  expect(parsedUrl.searchParams.get('pageSize')).toBe('10');
  expect(parsedUrl.searchParams.get('userId')).toBe('3');
  expect(requestOptions).toEqual(expect.any(Object));
});

test('loads admin points rules page successfully', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      items: [
        {
          dailyLimit: 1,
          effectiveFrom: '2026-04-01 00:00:00',
          effectiveTo: null,
          points: 15,
          ruleCode: 'activity_feedback',
          ruleName: '活动反馈',
          status: 'enabled'
        }
      ]
    })
  );

  const { wrapper } = await renderRoute('/admin/points/rules', { userId: '1' });

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('积分规则');
  expect(wrapper.text()).toContain('活动反馈');
  expect(wrapper.text()).toContain('activity_feedback');
});

test('loads admin points rules and saves one rule inline', async () => {
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            dailyLimit: 1,
            effectiveFrom: '2026-04-01 00:00:00',
            effectiveTo: null,
            points: 15,
            ruleCode: 'activity_feedback',
            ruleName: '活动反馈',
            status: 'enabled'
          }
        ]
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        dailyLimit: 2,
        effectiveFrom: '2026-04-01 00:00:00',
        effectiveTo: null,
        points: 20,
        ruleCode: 'activity_feedback',
        ruleName: '活动反馈',
        status: 'enabled'
      })
    );
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/points/rules', { userId: '1' });

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('活动反馈');
  expect(wrapper.text()).toContain('activity_feedback');

  const card = findRuleCard(wrapper, 'activity_feedback');
  await card.find('[data-testid="points-input"]').setValue('20');
  await card.find('[data-testid="daily-limit-input"]').setValue('2');
  await card.find('[data-testid="save-rule-button"]').trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/points/rules/activity_feedback',
    expect.objectContaining({
      body: JSON.stringify({
        dailyLimit: 2,
        effectiveFrom: '2026-04-01 00:00:00',
        effectiveTo: null,
        points: 20,
        status: 'enabled'
      }),
      method: 'PUT'
    })
  );
});

test('keeps inline edits when saving a rule fails', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            dailyLimit: null,
            effectiveFrom: null,
            effectiveTo: null,
            points: 10,
            ruleCode: 'activity_register',
            ruleName: '活动报名',
            status: 'enabled'
          }
        ]
      })
    )
    .mockRejectedValueOnce(new Error('积分规则保存失败'));

  const { wrapper } = await renderRoute('/admin/points/rules', { userId: '1' });

  await flushUi();
  await flushUi();

  const card = findRuleCard(wrapper, 'activity_register');
  await card.find('[data-testid="points-input"]').setValue('12');
  await card.find('[data-testid="save-rule-button"]').trigger('click');
  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('积分规则保存失败');
  expect(card.find('[data-testid="points-input"]').element.value).toBe('12');
});

test('does not submit when points value is empty', async () => {
  const fetchSpy = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      items: [
        {
          dailyLimit: null,
          effectiveFrom: null,
          effectiveTo: null,
          points: 10,
          ruleCode: 'activity_feedback',
          ruleName: '活动反馈',
          status: 'enabled'
        }
      ]
    })
  );
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/points/rules', { userId: '1' });

  await flushUi();
  await flushUi();

  const card = findRuleCard(wrapper, 'activity_feedback');
  await card.find('[data-testid="points-input"]').setValue('');
  await card.find('[data-testid="save-rule-button"]').trigger('click');
  await flushUi();
  await flushUi();

  expect(fetchSpy).toHaveBeenCalledTimes(1);
  expect(card.text()).toContain('请输入有效的积分值');
  expect(card.find('[data-testid="points-input"]').element.value).toBe('');
});

test('loads admin points ledger and re-queries with filters', async () => {
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            activityId: 1,
            balanceAfter: 35,
            bizId: 9,
            bizType: 'activity_feedback_grant',
            createdAt: '2026-04-05 10:30:00',
            pointsDelta: 15,
            remark: '活动反馈积分',
            userId: 3,
            userName: '张三'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            activityId: 1,
            balanceAfter: 20,
            bizId: 10,
            bizType: 'activity_feedback_reversal',
            createdAt: '2026-04-06 09:00:00',
            pointsDelta: -15,
            remark: '反馈驳回冲减',
            userId: 3,
            userName: '张三'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/points/ledger', { userId: '1' });

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('活动反馈积分');
  expect(wrapper.text()).toContain('+15');

  await wrapper.find('[data-testid="ledger-filter-user-id"]').setValue('3');
  await wrapper.find('[data-testid="ledger-filter-date-from"]').setValue('2026-04-01');
  await wrapper.find('[data-testid="ledger-filter-date-to"]').setValue('2026-04-07');
  await wrapper.find('[data-testid="ledger-filter-biz-type"]').setValue('activity_feedback_reversal');
  await wrapper.find('[data-testid="ledger-filter-form"]').trigger('submit');
  await flushUi();

  const [requestUrl, requestOptions] = fetchSpy.mock.calls[1];
  const parsedUrl = new URL(requestUrl, 'http://localhost');

  expect(parsedUrl.pathname).toBe('/api/admin/points/ledger');
  expect(parsedUrl.searchParams.get('bizType')).toBe('activity_feedback_reversal');
  expect(parsedUrl.searchParams.get('dateFrom')).toBe('2026-04-01');
  expect(parsedUrl.searchParams.get('dateTo')).toBe('2026-04-07');
  expect(parsedUrl.searchParams.get('page')).toBe('1');
  expect(parsedUrl.searchParams.get('pageSize')).toBe('10');
  expect(parsedUrl.searchParams.get('userId')).toBe('3');
  expect(requestOptions).toEqual(
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );

  await flushUi();
  expect(wrapper.text()).toContain('-15');
});

test('clears stale ledger rows when querying fails', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            activityId: null,
            balanceAfter: 50,
            bizId: 8,
            bizType: 'activity_register',
            createdAt: '2026-04-01 08:00:00',
            pointsDelta: 5,
            remark: '报名积分',
            userId: 4,
            userName: '李四'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    )
    .mockRejectedValueOnce(new Error('积分流水加载失败'));

  const { wrapper } = await renderRoute('/admin/points/ledger', { userId: '1' });

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('李四');

  await wrapper.find('[data-testid="ledger-filter-form"]').trigger('submit');
  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('积分流水加载失败');
  expect(wrapper.text()).not.toContain('李四');
});

test('formats invalid points delta safely on ledger page', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      items: [
        {
          activityId: 2,
          balanceAfter: 40,
          bizId: 11,
          bizType: 'reward_redemption',
          createdAt: '2026-04-06 11:00:00',
          pointsDelta: 'oops',
          remark: '异常积分数据',
          userId: 6,
          userName: '王五'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/admin/points/ledger', { userId: '1' });

  await flushUi();
  await flushUi();

  const delta = wrapper.find('[data-testid="ledger-points-delta"]');

  expect(delta.text()).toBe('0');
  expect(delta.classes()).not.toContain('is-positive');
  expect(delta.classes()).not.toContain('is-negative');
  expect(wrapper.text()).not.toContain('NaN');
});
