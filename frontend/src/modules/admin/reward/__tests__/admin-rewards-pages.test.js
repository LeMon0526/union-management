import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';
import {
  formatAdminRewardStatus,
  formatDateTime,
  formatRewardRedemptionStatus
} from '../../../../shared/utils/format.js';
import { createJsonResponse } from '../../../../test/test-utils.js';

let activeRouter = null;
let activeWrapper = null;

async function flushUi() {
  await Promise.resolve();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function flushReload() {
  await flushUi();
  await flushUi();
  await flushUi();
  await flushUi();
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

test('loads admin rewards for admin user 1 and renders inventory and status fields', async () => {
  const deferred = createDeferred();
  const filteredDeferred = createDeferred();
  const fetchSpy = vi
    .fn()
    .mockReturnValueOnce(deferred.promise)
    .mockReturnValueOnce(filteredDeferred.promise);
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/rewards', { userId: '1' });

  expect(wrapper.text()).toContain('加载中');
  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/admin/rewards?page=1&pageSize=10',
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
          availableStock: 49,
          exchangeEndAt: '2026-12-31 23:59:59',
          exchangeStartAt: '2026-12-01 00:00:00',
          name: '工会保温杯',
          pointsCost: 20,
          reservedStock: 1,
          rewardId: 1,
          status: 'enabled',
          stock: 50
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('20');
  expect(wrapper.text()).toContain('50');
  expect(wrapper.text()).toContain('1');
  expect(wrapper.text()).toContain('49');
  expect(wrapper.text()).toContain(formatAdminRewardStatus('enabled'));
  expect(wrapper.text()).toContain(
    `兑换时间：${formatDateTime('2026-12-01 00:00:00')} - ${formatDateTime('2026-12-31 23:59:59')}`
  );

  const disabledFilter = wrapper.findAll('button').find((button) => button.text() === '已下架');

  expect(disabledFilter).toBeTruthy();

  await disabledFilter.trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/rewards?page=1&pageSize=10&status=disabled',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );

  filteredDeferred.resolve(
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    })
  );

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('暂无奖品');
});

test('renders reward create entry and edit link on the rewards list page', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      items: [
        {
          availableStock: 49,
          exchangeEndAt: '2026-12-31 23:59:59',
          exchangeStartAt: '2026-12-01 00:00:00',
          name: '工会保温杯',
          pointsCost: 20,
          reservedStock: 1,
          rewardId: 1,
          status: 'enabled',
          stock: 50
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/admin/rewards', { userId: '1' });

  expect(wrapper.find('a[href="/admin/rewards/create"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/rewards/1/edit"]').exists()).toBe(true);
});

test('loads admin reward edit form and pre-fills current reward detail', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      rewardId: 1,
      name: '工会保温杯',
      description: '日常通勤保温杯。',
      level: 'basic',
      pointsCost: 20,
      stock: 50,
      reservedStock: 1,
      availableStock: 49,
      coverFileId: 8,
      galleryFileIds: [9, 10],
      exchangeStartAt: '2026-12-01 00:00:00',
      exchangeEndAt: '2026-12-31 23:59:59',
      status: 'enabled',
      sort: 1
    })
  );

  const { wrapper } = await renderRoute('/admin/rewards/1/edit', { userId: '1' });

  expect(wrapper.text()).toContain('编辑奖品');
  expect(wrapper.get('input[name="name"]').element.value).toBe('工会保温杯');
  expect(wrapper.get('input[name="pointsCost"]').element.value).toBe('20');
  expect(wrapper.get('input[name="galleryFileIds"]').element.value).toBe('9, 10');
});

test('submits the admin reward create form and returns to the rewards list', async () => {
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        rewardId: 4,
        name: '工会运动毛巾',
        pointsCost: 15,
        stock: 80,
        reservedStock: 0,
        availableStock: 80,
        status: 'enabled'
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [],
        page: 1,
        pageSize: 10,
        total: 0
      })
    );
  globalThis.fetch = fetchSpy;

  const { router, wrapper } = await renderRoute('/admin/rewards/create', { userId: '1' });

  await wrapper.get('input[name="name"]').setValue('工会运动毛巾');
  await wrapper.get('textarea[name="description"]').setValue('适合活动纪念兑换。');
  await wrapper.get('input[name="level"]').setValue('basic');
  await wrapper.get('input[name="pointsCost"]').setValue('15');
  await wrapper.get('input[name="stock"]').setValue('80');
  await wrapper.get('input[name="coverFileId"]').setValue('8');
  await wrapper.get('input[name="galleryFileIds"]').setValue('9, 10');
  await wrapper.get('input[name="exchangeStartAt"]').setValue('2026-12-01 00:00:00');
  await wrapper.get('input[name="exchangeEndAt"]').setValue('2026-12-31 23:59:59');
  await wrapper.get('input[name="sort"]').setValue('4');
  await wrapper.get('select[name="status"]').setValue('enabled');
  await wrapper.get('form').trigger('submit');
  await flushReload();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    '/api/admin/rewards',
    expect.objectContaining({
      body: expect.any(String),
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
        'x-user-id': '1'
      }),
      method: 'POST'
    })
  );
  expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toEqual({
    coverFileId: 8,
    description: '适合活动纪念兑换。',
    exchangeEndAt: '2026-12-31 23:59:59',
    exchangeStartAt: '2026-12-01 00:00:00',
    galleryFileIds: [9, 10],
    level: 'basic',
    name: '工会运动毛巾',
    pointsCost: 15,
    sort: 4,
    status: 'enabled',
    stock: 80
  });
  expect(router.currentRoute.value.fullPath).toBe('/admin/rewards');
});

test('loads admin reward redemptions for admin user 1 and supports status filtering', async () => {
  const deferred = createDeferred();
  const filteredDeferred = createDeferred();
  const fetchSpy = vi
    .fn()
    .mockReturnValueOnce(deferred.promise)
    .mockReturnValueOnce(filteredDeferred.promise);
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions', { userId: '1' });

  expect(wrapper.text()).toContain('加载中');
  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/admin/reward-redemptions?page=1&pageSize=10',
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
          appliedAt: '2026-04-01 10:30:00',
          pointsCost: 20,
          redeemNo: 'RD202604010001',
          redemptionId: 11,
          rewardName: '工会保温杯',
          status: 'pending',
          userName: '张三'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    })
  );

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('RD202604010001');
  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('20');
  expect(wrapper.text()).toContain(formatRewardRedemptionStatus('pending'));
  expect(wrapper.text()).toContain(formatDateTime('2026-04-01 10:30:00'));
  expect(wrapper.find('a').attributes('href')).toBe('/admin/reward-redemptions/11');

  const approvedFilter = wrapper.findAll('button').find((button) => button.text() === '待发货');

  expect(approvedFilter).toBeTruthy();

  await approvedFilter.trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions?page=1&pageSize=10&status=approved',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );

  filteredDeferred.resolve(
    createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    })
  );

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('暂无兑换申请');
});

test('loads pending redemption detail and approves it before reloading detail', async () => {
  const initialDetail = {
    member: {
      departmentName: '技术部',
      name: '张三',
      userId: 9
    },
    pointsRefundRecord: null,
    pointsSpendRecord: {
      points: 300,
      recordId: 901
    },
    receiver: {
      address: '软件园 88 号',
      city: '深圳市',
      district: '南山区',
      mobile: '13800138000',
      name: '张三',
      province: '广东省'
    },
    redeemNo: 'RD202604010001',
    redemptionId: 11,
    rejectReason: '',
    reward: {
      coverUrl: 'https://example.com/cup.jpg',
      description: '316 不锈钢',
      name: '工会保温杯',
      rewardId: 5
    },
    shipping: null,
    status: 'pending',
    statusLogs: [
      {
        createdAt: '2026-04-01 10:30:00',
        message: '会员提交兑换申请',
        status: 'pending'
      }
    ]
  };
  const approvedDetail = {
    ...initialDetail,
    status: 'approved',
    statusLogs: [
      ...initialDetail.statusLogs,
      {
        createdAt: '2026-04-01 11:00:00',
        message: '管理员审核通过',
        status: 'approved'
      }
    ]
  };
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse(initialDetail))
    .mockResolvedValueOnce(createJsonResponse({ success: true }))
    .mockResolvedValueOnce(createJsonResponse(approvedDetail));
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions/11', { userId: '1' });

  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    '/api/admin/reward-redemptions/11',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );
  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('RD202604010001');
  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('技术部');
  expect(wrapper.text()).toContain('316 不锈钢');
  expect(wrapper.text()).toContain('软件园 88 号');
  expect(wrapper.text()).toContain(formatRewardRedemptionStatus('pending'));

  const rejectReasonInput = wrapper.find('textarea');
  const approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');
  const rejectButton = wrapper.findAll('button').find((button) => button.text() === '提交驳回');

  expect(rejectReasonInput.exists()).toBe(true);
  expect(approveButton).toBeTruthy();
  expect(rejectButton).toBeTruthy();

  await rejectButton.trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenCalledTimes(1);
  expect(wrapper.text()).toContain('请填写驳回原因');

  await approveButton.trigger('click');
  await flushReload();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/11/approve',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      }),
      method: 'POST'
    })
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    '/api/admin/reward-redemptions/11',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );
  expect(wrapper.text()).toContain(formatRewardRedemptionStatus('approved'));
  expect(wrapper.text()).toContain('管理员审核通过');
});

test('loads approved redemption detail and ships it before reloading detail', async () => {
  const initialDetail = {
    member: {
      departmentName: '财务部',
      name: '李四',
      userId: 10
    },
    pointsRefundRecord: null,
    pointsSpendRecord: {
      points: 500,
      recordId: 902
    },
    receiver: {
      address: '世纪大道 100 号',
      city: '上海市',
      district: '浦东新区',
      mobile: '13900139000',
      name: '李四',
      province: '上海市'
    },
    redeemNo: 'RD202604020001',
    redemptionId: 12,
    rejectReason: '',
    reward: {
      coverUrl: 'https://example.com/rice-cooker.jpg',
      description: '智能电饭煲',
      name: '品牌电饭煲',
      rewardId: 6
    },
    shipping: null,
    status: 'approved',
    statusLogs: [
      {
        createdAt: '2026-04-02 09:00:00',
        message: '等待发货',
        status: 'approved'
      }
    ]
  };
  const shippedDetail = {
    ...initialDetail,
    shipping: {
      company: '顺丰速运',
      confirmedAt: null,
      shippedAt: '2026-04-02 15:00:00',
      status: 'shipped',
      trackingNo: 'SF1234567890'
    },
    status: 'shipped',
    statusLogs: [
      ...initialDetail.statusLogs,
      {
        createdAt: '2026-04-02 15:00:00',
        message: '已录入物流单号',
        status: 'shipped'
      }
    ]
  };
  const fetchSpy = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse(initialDetail))
    .mockResolvedValueOnce(createJsonResponse({ success: true }))
    .mockResolvedValueOnce(createJsonResponse(shippedDetail));
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions/12', { userId: '1' });

  expect(wrapper.text()).toContain('品牌电饭煲');
  expect(wrapper.text()).toContain(formatRewardRedemptionStatus('approved'));

  const companyInput = wrapper.find('input[name="company"]');
  const trackingInput = wrapper.find('input[name="trackingNo"]');
  const shipButton = wrapper.findAll('button').find((button) => button.text() === '确认发货');

  expect(companyInput.exists()).toBe(true);
  expect(trackingInput.exists()).toBe(true);
  expect(shipButton).toBeTruthy();

  await shipButton.trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenCalledTimes(1);
  expect(wrapper.text()).toContain('请填写物流公司和运单号');

  await companyInput.setValue('顺丰速运');
  await trackingInput.setValue('SF1234567890');
  await shipButton.trigger('click');
  await flushReload();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/12/ship',
    expect.objectContaining({
      body: JSON.stringify({
        company: '顺丰速运',
        trackingNo: 'SF1234567890'
      }),
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
        'x-user-id': '1'
      }),
      method: 'POST'
    })
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    '/api/admin/reward-redemptions/12',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '1'
      })
    })
  );
  expect(wrapper.text()).toContain(formatRewardRedemptionStatus('shipped'));
  expect(wrapper.text()).toContain('顺丰速运');
  expect(wrapper.text()).toContain('SF1234567890');
});

test('keeps loaded detail visible when approve reject or ship actions fail', async () => {
  const pendingDetail = {
    member: {
      departmentName: '技术部',
      name: '张三',
      userId: 9
    },
    pointsRefundRecord: null,
    pointsSpendRecord: {
      points: 300,
      recordId: 901
    },
    receiver: {
      address: '软件园 88 号',
      city: '深圳市',
      district: '南山区',
      mobile: '13800138000',
      name: '张三',
      province: '广东省'
    },
    redeemNo: 'RD202604010001',
    redemptionId: 11,
    rejectReason: '',
    reward: {
      coverUrl: 'https://example.com/cup.jpg',
      description: '316 不锈钢',
      name: '工会保温杯',
      rewardId: 5
    },
    shipping: null,
    status: 'pending',
    statusLogs: []
  };
  const approveFailureFetch = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse(pendingDetail))
    .mockResolvedValueOnce(
      createJsonResponse(
        {
          message: '审核失败'
        },
        {
          status: 500,
          statusText: 'Server Error'
        }
      )
    );
  globalThis.fetch = approveFailureFetch;

  let rendered = await renderRoute('/admin/reward-redemptions/11', { userId: '1' });
  let wrapper = rendered.wrapper;
  let approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');

  expect(approveButton).toBeTruthy();

  await approveButton.trigger('click');
  await flushReload();

  expect(wrapper.text()).toContain('审核失败');
  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('提交驳回');
  expect(wrapper.text()).not.toBe('审核失败');

  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;

  const rejectFailureFetch = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse(pendingDetail))
    .mockResolvedValueOnce(
      createJsonResponse(
        {
          message: '驳回失败'
        },
        {
          status: 500,
          statusText: 'Server Error'
        }
      )
    );
  globalThis.fetch = rejectFailureFetch;

  rendered = await renderRoute('/admin/reward-redemptions/11', { userId: '1' });
  wrapper = rendered.wrapper;
  const rejectReasonInput = wrapper.find('textarea');
  const rejectButton = wrapper.findAll('button').find((button) => button.text() === '提交驳回');

  await rejectReasonInput.setValue('资料不完整');
  await rejectButton.trigger('click');
  await flushReload();

  expect(wrapper.text()).toContain('驳回失败');
  expect(wrapper.text()).toContain('工会保温杯');
  expect(rejectReasonInput.element.value).toBe('资料不完整');
  expect(wrapper.text()).not.toBe('驳回失败');

  activeWrapper?.unmount();
  activeWrapper = null;
  activeRouter?.dispose();
  activeRouter = null;

  const approvedDetail = {
    ...pendingDetail,
    redeemNo: 'RD202604020001',
    redemptionId: 12,
    reward: {
      coverUrl: 'https://example.com/rice-cooker.jpg',
      description: '智能电饭煲',
      name: '品牌电饭煲',
      rewardId: 6
    },
    status: 'approved'
  };
  const shipFailureFetch = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse(approvedDetail))
    .mockResolvedValueOnce(
      createJsonResponse(
        {
          message: '发货失败'
        },
        {
          status: 500,
          statusText: 'Server Error'
        }
      )
    );
  globalThis.fetch = shipFailureFetch;

  rendered = await renderRoute('/admin/reward-redemptions/12', { userId: '1' });
  wrapper = rendered.wrapper;
  const companyInput = wrapper.find('input[name="company"]');
  const trackingInput = wrapper.find('input[name="trackingNo"]');
  const shipButton = wrapper.findAll('button').find((button) => button.text() === '确认发货');

  await companyInput.setValue('顺丰速运');
  await trackingInput.setValue('SF1234567890');
  await shipButton.trigger('click');
  await flushReload();

  expect(wrapper.text()).toContain('发货失败');
  expect(wrapper.text()).toContain('品牌电饭煲');
  expect(wrapper.text()).toContain('物流公司');
  expect(wrapper.text()).not.toBe('发货失败');
});
