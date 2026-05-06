import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { createMemberApi } from '../../../../api/member.js';
import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import { createJsonResponse, createMockResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;
let fetchSpy = null;

async function flushUi() {
  await Promise.resolve();
  await nextTick();
}

async function waitFor(condition, { attempts = 20 } = {}) {
  for (let index = 0; index < attempts; index += 1) {
    if (condition()) {
      return;
    }

    await flushUi();
  }

  throw new Error('Condition was not met before timing out.');
}

function mockFetchSequence(...responses) {
  fetchSpy = vi.fn();

  for (const response of responses) {
    fetchSpy.mockResolvedValueOnce(response);
  }

  globalThis.fetch = fetchSpy;

  return fetchSpy;
}

async function renderRoute(path, { userId = '2' } = {}) {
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

  await router.isReady();
  await flushUi();
  await flushUi();

  return { router, wrapper };
}

async function renderPointsRoute({ userId = '2' } = {}) {
  return renderRoute('/points', { userId });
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
  fetchSpy = null;
  vi.restoreAllMocks();
});

test('renders the routed points page and sends authenticated requests', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_reversal',
          id: 1,
          pointsDelta: -15,
          remark: '反馈驳回冲减'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { router, wrapper } = await renderPointsRoute();

  expect(router.currentRoute.value.fullPath).toBe('/points');
  expect(wrapper.text()).toContain('积分中心');
  expect(wrapper.text()).toContain('35');
  expect(wrapper.text()).toContain('反馈驳回冲减');
  expect(fetchSpy).toHaveBeenCalledTimes(2);
  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    '/api/member/points/account',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/member/points/ledger?page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('reloads the routed points page when the selected user changes', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_reversal',
          id: 1,
          pointsDelta: -15,
          remark: '反馈驳回冲减'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }),
    createJsonResponse({
      availablePoints: 88,
      earnedPoints: 120,
      frozenPoints: 0,
      reversedPoints: 0,
      spentPoints: 32
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_register',
          id: 2,
          pointsDelta: 20,
          remark: '报名奖励'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderPointsRoute({ userId: '2' });

  expect(wrapper.find('.points-hero__value').text()).toBe('35');
  expect(wrapper.text()).toContain('反馈驳回冲减');

  session.setUserId('4');
  await waitFor(() => wrapper.find('.points-hero__value').text() === '88');

  expect(wrapper.find('.points-hero__value').text()).toBe('88');
  expect(wrapper.text()).toContain('报名奖励');
  expect(fetchSpy).toHaveBeenCalledTimes(4);
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    '/api/member/points/account',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '4'
      })
    })
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    4,
    '/api/member/points/ledger?page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '4'
      })
    })
  );
});

test('clears stale points totals when a reload fails', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_reversal',
          id: 1,
          pointsDelta: -15,
          remark: '反馈驳回冲减'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }),
    createJsonResponse({
      availablePoints: 88,
      earnedPoints: 120,
      frozenPoints: 0,
      reversedPoints: 0,
      spentPoints: 32
    }),
    createMockResponse(
      {
        message: '积分流水加载失败'
      },
      {
        headers: {
          'content-type': 'application/json'
        },
        status: 500,
        statusText: 'Internal Server Error'
      }
    )
  );

  const { wrapper } = await renderPointsRoute({ userId: '2' });

  expect(wrapper.find('.points-hero__value').text()).toBe('35');

  session.setUserId('4');
  await waitFor(() => wrapper.find('.points-hero__value').text() === '0');

  expect(wrapper.find('.points-hero__value').text()).toBe('0');
  expect(wrapper.find('.points-ledger__error').text()).toContain('积分流水加载失败');
  expect(wrapper.text()).not.toContain('反馈驳回冲减');
});

test('reloads the routed ledger when the filter changes bizType', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_reversal',
          id: 1,
          pointsDelta: -15,
          remark: '反馈驳回冲减'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }),
    createJsonResponse({
      availablePoints: 44,
      earnedPoints: 64,
      frozenPoints: 0,
      reversedPoints: 20,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_grant',
          id: 2,
          pointsDelta: 20,
          remark: '反馈奖励'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderPointsRoute({ userId: '2' });

  expect(wrapper.text()).toContain('反馈驳回冲减');

  const rewardFilterButton = wrapper
    .findAll('.points-ledger__filter')
    .find((button) => button.text() === '奖励');

  await rewardFilterButton.trigger('click');
  await waitFor(() => wrapper.text().includes('反馈奖励'));

  expect(wrapper.find('.points-hero__value').text()).toBe('44');
  expect(wrapper.text()).toContain('反馈奖励');
  expect(fetchSpy).toHaveBeenCalledTimes(4);
  expect(fetchSpy).toHaveBeenNthCalledWith(
    4,
    '/api/member/points/ledger?bizType=activity_feedback_grant&page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('gets reward list with query params', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '2'
  });

  await api.getRewards({
    page: 1,
    pageSize: 10,
    status: 'exchangeable'
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/rewards?page=1&pageSize=10&status=exchangeable',
    expect.any(Object)
  );
});

test('creates reward redemption requests', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ redemptionId: 4 }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '2'
  });

  await api.createRewardRedemption({
    quantity: 1,
    receiverAddress: '世纪大道100号',
    receiverCity: '上海市',
    receiverDistrict: '浦东新区',
    receiverMobile: '13900000002',
    receiverName: '张三',
    receiverProvince: '上海市',
    remark: '工作日收件',
    rewardItemId: 1
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/reward-redemptions',
    expect.objectContaining({
      body: JSON.stringify({
        quantity: 1,
        receiverAddress: '世纪大道100号',
        receiverCity: '上海市',
        receiverDistrict: '浦东新区',
        receiverMobile: '13900000002',
        receiverName: '张三',
        receiverProvince: '上海市',
        remark: '工作日收件',
        rewardItemId: 1
      }),
      method: 'POST'
    })
  );
});

test('renders reward entry buttons on the routed points page', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    })
  );

  const { wrapper } = await renderPointsRoute();

  expect(wrapper.text()).toContain('浏览奖品');
  expect(wrapper.text()).toContain('兑换记录');
  expect(wrapper.text()).toContain('全部明细');
});

test('navigates to the reward list from the points page', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    }),
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    })
  );

  const { router, wrapper } = await renderPointsRoute();
  const rewardsButton = wrapper.findAll('button').find((button) => button.text() === '浏览奖品');

  await rewardsButton.trigger('click');
  await waitFor(() => router.currentRoute.value.fullPath === '/rewards');

  expect(router.currentRoute.value.fullPath).toBe('/rewards');
});

test('navigates to reward redemptions from the points page', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    })
  );

  const { router, wrapper } = await renderPointsRoute();
  const redemptionsButton = wrapper.findAll('button').find((button) => button.text() === '兑换记录');

  await redemptionsButton.trigger('click');
  await waitFor(() => router.currentRoute.value.fullPath === '/reward-redemptions');

  expect(router.currentRoute.value.fullPath).toBe('/reward-redemptions');
});

test('navigates to the standalone points ledger page from the points page', async () => {
  mockFetchSequence(
    createJsonResponse({
      availablePoints: 35,
      earnedPoints: 50,
      frozenPoints: 0,
      reversedPoints: 15,
      spentPoints: 0
    }),
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_signin',
          id: 2,
          pointsDelta: 10,
          remark: '现场签到奖励'
        }
      ],
      page: 1,
      pageSize: 20,
      total: 1
    })
  );

  const { router, wrapper } = await renderPointsRoute();
  const ledgerButton = wrapper.findAll('button').find((button) => button.text() === '全部明细');

  await ledgerButton.trigger('click');
  await waitFor(() => router.currentRoute.value.fullPath === '/points/ledger');

  expect(router.currentRoute.value.fullPath).toBe('/points/ledger');
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    '/api/member/points/ledger?page=1&pageSize=20',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('renders the standalone points ledger page and filters by bizType', async () => {
  mockFetchSequence(
    createJsonResponse({
      items: [
        {
          bizType: 'activity_signin',
          id: 2,
          pointsDelta: 10,
          remark: '现场签到奖励'
        }
      ],
      page: 1,
      pageSize: 20,
      total: 1
    }),
    createJsonResponse({
      items: [
        {
          bizType: 'activity_feedback_grant',
          id: 3,
          pointsDelta: 20,
          remark: '反馈奖励'
        }
      ],
      page: 1,
      pageSize: 20,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/points/ledger');

  expect(wrapper.text()).toContain('积分明细');
  expect(wrapper.text()).toContain('现场签到奖励');
  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    '/api/member/points/ledger?page=1&pageSize=20',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );

  const rewardFilterButton = wrapper
    .findAll('button')
    .find((button) => button.text() === '奖励');

  await rewardFilterButton.trigger('click');
  await waitFor(() => wrapper.text().includes('反馈奖励'));

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/member/points/ledger?bizType=activity_feedback_grant&page=1&pageSize=20',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('renders redemption records and filters by status', async () => {
  mockFetchSequence(
    createJsonResponse({
      items: [
        {
          redemptionId: 3,
          redeemNo: 'RD20261215020003',
          rewardName: '工会双肩包',
          pointsCost: 99,
          status: 'shipped',
          statusText: '已发货',
          appliedAt: '2026-12-15 12:30:00'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }),
    createJsonResponse({
      items: [
        {
          redemptionId: 1,
          redeemNo: 'RD20261215020001',
          rewardName: '工会保温杯',
          pointsCost: 20,
          status: 'pending',
          statusText: '待审核',
          appliedAt: '2026-12-15 09:00:00'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/reward-redemptions');

  expect(wrapper.text()).toContain('工会双肩包');

  const pendingButton = wrapper.findAll('button').find((button) => button.text() === '待审核');
  await pendingButton.trigger('click');
  await waitFor(() => wrapper.text().includes('工会保温杯'));

  expect(wrapper.text()).toContain('工会保温杯');
  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    '/api/member/reward-redemptions?page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/member/reward-redemptions?page=1&pageSize=10&status=pending',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('renders redemption detail with receiver, shipping and logs', async () => {
  mockFetchSequence(
    createJsonResponse({
      redemptionId: 3,
      redeemNo: 'RD20261215020003',
      status: 'shipped',
      statusText: '已发货',
      pointsCost: 99,
      rejectionReason: '',
      reward: {
        rewardItemId: 2,
        name: '工会双肩包'
      },
      receiver: {
        name: '李四',
        mobile: '13900000003',
        province: '上海市',
        city: '上海市',
        district: '徐汇区',
        address: '漕溪北路88号'
      },
      shipping: {
        company: '顺丰',
        trackingNo: 'SF123456'
      },
      logs: [
        {
          id: 1,
          status: 'approved',
          message: '审核通过',
          createdAt: '2026-12-16 10:00:00'
        }
      ]
    })
  );

  const { wrapper } = await renderRoute('/reward-redemptions/3');

  expect(wrapper.text()).toContain('工会双肩包');
  expect(wrapper.text()).toContain('李四');
  expect(wrapper.text()).toContain('上海市上海市徐汇区漕溪北路88号');
  expect(wrapper.text()).toContain('顺丰');
  expect(wrapper.text()).toContain('审核通过');
  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/member/reward-redemptions/3',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});

test('renders the reward list with status filters and reward cards', async () => {
  mockFetchSequence(
    createJsonResponse({
      items: [
        {
          rewardId: 1,
          name: '工会保温杯',
          pointsCost: 20,
          availableStock: 58,
          exchangeStatus: 'exchangeable',
          exchangeStatusText: '可兑换'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/rewards');

  expect(wrapper.text()).toContain('奖品列表');
  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('20');
  expect(wrapper.text()).toContain('可兑换');
});

test('reloads the reward list when the selected user changes', async () => {
  mockFetchSequence(
    createJsonResponse({
      items: [
        {
          rewardId: 1,
          name: '工会保温杯',
          pointsCost: 20,
          availableStock: 58,
          exchangeStatus: 'exchangeable',
          exchangeStatusText: '可兑换'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }),
    createJsonResponse({
      items: [
        {
          rewardId: 2,
          name: '纪念徽章',
          pointsCost: 10,
          availableStock: 0,
          exchangeStatus: 'insufficient_points',
          exchangeStatusText: '积分不足'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/rewards', { userId: '2' });

  expect(wrapper.text()).toContain('工会保温杯');

  session.setUserId('4');
  await waitFor(() => wrapper.text().includes('纪念徽章'));

  expect(wrapper.text()).toContain('纪念徽章');
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/member/rewards?page=1&pageSize=10&status=exchangeable',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '4'
      })
    })
  );
});

test('renders reward detail and links to redeem when redeemable', async () => {
  mockFetchSequence(
    createJsonResponse({
      rewardId: 1,
      name: '工会保温杯',
      description: '年度积分兑换奖品。',
      pointsCost: 20,
      availableStock: 58,
      canRedeem: true,
      redeemDisabledReason: '',
      media: [{ fileId: 8, url: 'https://example.com/reward-8.jpg' }]
    })
  );

  const { router, wrapper } = await renderRoute('/rewards/1');
  const redeemButton = wrapper.findAll('button').find((button) => button.text() === '立即兑换');

  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('年度积分兑换奖品。');
  expect(wrapper.find('a[href="https://example.com/reward-8.jpg"]').exists()).toBe(true);

  await redeemButton.trigger('click');
  expect(router.currentRoute.value.fullPath).toBe('/rewards/1/redeem');
});

test('shows loading state before reward detail resolves and reloads on selected user change', async () => {
  const firstDeferred = {};
  firstDeferred.promise = new Promise((resolve) => {
    firstDeferred.resolve = resolve;
  });

  globalThis.fetch = vi
    .fn()
    .mockReturnValueOnce(firstDeferred.promise)
    .mockResolvedValueOnce(createJsonResponse({
      rewardId: 1,
      name: '纪念徽章',
      description: '不同会员状态下不可兑换。',
      pointsCost: 10,
      availableStock: 100,
      canRedeem: false,
      redeemDisabledReason: '当前未开放兑换',
      media: []
    }));

  const { wrapper } = await renderRoute('/rewards/1', { userId: '2' });

  expect(wrapper.text()).toContain('正在加载奖品信息');
  expect(wrapper.text()).not.toContain('未找到奖品信息');

  firstDeferred.resolve(createJsonResponse({
    rewardId: 1,
    name: '工会保温杯',
    description: '年度积分兑换奖品。',
    pointsCost: 20,
    availableStock: 58,
    canRedeem: true,
    redeemDisabledReason: '',
    media: []
  }));

  await waitFor(() => wrapper.text().includes('工会保温杯'));

  session.setUserId('4');
  await waitFor(() => wrapper.text().includes('当前未开放兑换'));

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/member/rewards/1',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '4'
      })
    })
  );
});

test('blocks redeem navigation when reward cannot be redeemed', async () => {
  mockFetchSequence(
    createJsonResponse({
      rewardId: 2,
      name: '纪念徽章',
      description: '兑换期未开始。',
      pointsCost: 10,
      availableStock: 100,
      canRedeem: false,
      redeemDisabledReason: '当前未开放兑换',
      media: []
    })
  );

  const { wrapper } = await renderRoute('/rewards/2');

  expect(wrapper.text()).toContain('当前未开放兑换');
  expect(wrapper.text()).not.toContain('立即兑换');
});

test('submits a reward redemption request and redirects to detail', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse({
      rewardId: 1,
      name: '工会保温杯',
      pointsCost: 20,
      availableStock: 58,
      canRedeem: true,
      redeemDisabledReason: '',
      media: []
    }))
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 4,
      redeemNo: 'RD20261215020004',
      rewardItemId: 1,
      status: 'pending',
      pointsCost: 20
    }))
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 4,
      redeemNo: 'RD20261215020004',
      status: 'pending',
      statusText: '待审核',
      reward: {
        rewardItemId: 1,
        name: '工会保温杯'
      },
      receiver: {
        name: '张三',
        mobile: '13900000002',
        province: '上海市',
        city: '上海市',
        district: '浦东新区',
        address: '世纪大道100号'
      },
      logs: []
    }));

  const { router, wrapper } = await renderRoute('/rewards/1/redeem');

  await wrapper.find('input[name="receiverName"]').setValue('张三');
  await wrapper.find('input[name="receiverMobile"]').setValue('13900000002');
  await wrapper.find('input[name="receiverProvince"]').setValue('上海市');
  await wrapper.find('input[name="receiverCity"]').setValue('上海市');
  await wrapper.find('input[name="receiverDistrict"]').setValue('浦东新区');
  await wrapper.find('textarea[name="receiverAddress"]').setValue('世纪大道100号');
  await wrapper.find('textarea[name="remark"]').setValue('工作日收件');
  await wrapper.find('button[type="submit"]').trigger('submit');

  await waitFor(() => router.currentRoute.value.fullPath === '/reward-redemptions/4');
  const redemptionRequest = globalThis.fetch.mock.calls[1];

  expect(redemptionRequest[0]).toBe('/api/member/reward-redemptions');
  expect(redemptionRequest[1]).toEqual(expect.objectContaining({
    method: 'POST'
  }));
  expect(JSON.parse(redemptionRequest[1].body)).toEqual(expect.objectContaining({
    rewardItemId: 1,
    receiverName: '张三'
  }));
});

test('shows a blocking state when the reward cannot be redeemed', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(createJsonResponse({
    rewardId: 2,
    name: '纪念徽章',
    canRedeem: false,
    redeemDisabledReason: '当前未开放兑换',
    media: []
  }));

  const { wrapper } = await renderRoute('/rewards/2/redeem');

  expect(wrapper.text()).toContain('当前未开放兑换');
  expect(wrapper.find('form').exists()).toBe(false);
});

test('reloads the redeem page when the reward route param changes', async () => {
  mockFetchSequence(
    createJsonResponse({
      rewardId: 1,
      name: '工会保温杯',
      pointsCost: 20,
      availableStock: 58,
      canRedeem: true,
      redeemDisabledReason: '',
      media: []
    }),
    createJsonResponse({
      rewardId: 2,
      name: '纪念徽章',
      pointsCost: 10,
      availableStock: 100,
      canRedeem: false,
      redeemDisabledReason: '当前未开放兑换',
      media: []
    })
  );

  const { router, wrapper } = await renderRoute('/rewards/1/redeem');

  expect(wrapper.text()).toContain('工会保温杯');

  await router.push('/rewards/2/redeem');
  await waitFor(() => wrapper.text().includes('纪念徽章'));

  expect(wrapper.text()).toContain('当前未开放兑换');
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/member/rewards/2',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '2'
      })
    })
  );
});
