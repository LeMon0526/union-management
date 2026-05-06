# Member Reward Redemption Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the member reward browsing and redemption flow in the existing Vue H5 frontend so users can browse rewards, submit redemption requests, and view redemption progress.

**Architecture:** Extend the current member points module with five route-backed pages and keep business decisions driven by the existing member reward APIs. Reuse the current custom router, `MobilePage` shell, and session-aware API layer; add only focused display helpers for reward status and redemption status where needed.

**Tech Stack:** Vue 3, custom router, native fetch API client, Vitest, Vue Test Utils

---

## File Map

### Create

- `frontend/src/modules/member/points/member-reward-list-page.vue`
- `frontend/src/modules/member/points/member-reward-detail-page.vue`
- `frontend/src/modules/member/points/member-reward-redeem-page.vue`
- `frontend/src/modules/member/points/member-reward-redemptions-page.vue`
- `frontend/src/modules/member/points/member-reward-redemption-detail-page.vue`

### Modify

- `frontend/src/api/member.js`
- `frontend/src/router/index.js`
- `frontend/src/modules/member/points/points-center-page.vue`
- `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- `frontend/src/shared/utils/format.js`

## Task 1: Extend Member Reward API and Add Points Center Entrypoints

**Files:**
- Modify: `frontend/src/api/member.js`
- Modify: `frontend/src/modules/member/points/points-center-page.vue`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`

- [ ] **Step 1: Write the failing tests for reward API methods and points-center navigation**

```js
test('gets reward list with query params', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '2'
  });

  await api.getRewards({
    status: 'exchangeable',
    page: 1,
    pageSize: 10
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/rewards?status=exchangeable&page=1&pageSize=10',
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
    rewardItemId: 1,
    quantity: 1,
    receiverName: '张三',
    receiverMobile: '13900000002',
    receiverProvince: '上海市',
    receiverCity: '上海市',
    receiverDistrict: '浦东新区',
    receiverAddress: '世纪大道100号',
    remark: '工作日收件'
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/reward-redemptions',
    expect.objectContaining({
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: FAIL because the reward API methods, buttons, and routes do not exist yet.

- [ ] **Step 3: Add the member reward API methods**

```js
export function createMemberApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/member/activities', { params: query }),
    getMyActivities: (query = {}) => request('/api/member/my-activities', { params: query }),
    getActivityDetail: (activityId) => request(`/api/member/activities/${activityId}`),
    getActivityFeedback: (activityId) => request(`/api/member/activities/${activityId}/feedback`),
    registerActivity: (activityId) =>
      request(`/api/member/activities/${activityId}/registrations`, { method: 'POST' }),
    submitActivityFeedback: (activityId, body) =>
      request(`/api/member/activities/${activityId}/feedback`, {
        body,
        method: 'POST'
      }),
    resubmitActivityFeedback: (activityId, body) =>
      request(`/api/member/activities/${activityId}/feedback/resubmit`, {
        body,
        method: 'POST'
      }),
    getPointsAccount: () => request('/api/member/points/account'),
    getPointsLedger: (query = {}) => request('/api/member/points/ledger', { params: query }),
    getRewards: (query = {}) => request('/api/member/rewards', { params: query }),
    getRewardDetail: (rewardId) => request(`/api/member/rewards/${rewardId}`),
    createRewardRedemption: (body) =>
      request('/api/member/reward-redemptions', {
        body,
        method: 'POST'
      }),
    getRewardRedemptions: (query = {}) =>
      request('/api/member/reward-redemptions', { params: query }),
    getRewardRedemptionDetail: (redemptionId) =>
      request(`/api/member/reward-redemptions/${redemptionId}`)
  };
}
```

- [ ] **Step 4: Add reward routes and points-center entry buttons**

```js
const routes = [
  {
    component: PointsCenterPage,
    path: '/points'
  },
  {
    component: MemberRewardListPage,
    path: '/rewards'
  },
  {
    component: MemberRewardDetailPage,
    path: '/rewards/:rewardId'
  },
  {
    component: MemberRewardRedeemPage,
    path: '/rewards/:rewardId/redeem'
  },
  {
    component: MemberRewardRedemptionsPage,
    path: '/reward-redemptions'
  },
  {
    component: MemberRewardRedemptionDetailPage,
    path: '/reward-redemptions/:id'
  }
];
```

```vue
<section class="points-actions" aria-label="积分兑换入口">
  <button class="points-action" type="button" @click="router.push('/rewards')">
    浏览奖品
  </button>
  <button class="points-action points-action--secondary" type="button" @click="router.push('/reward-redemptions')">
    兑换记录
  </button>
</section>
```

- [ ] **Step 5: Re-run the points tests**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: PASS for the new API and points-entry tests, even if new route pages are still placeholders.

## Task 2: Add Reward Status Formatting and Reward Browsing Pages

**Files:**
- Create: `frontend/src/modules/member/points/member-reward-list-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-detail-page.vue`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`

- [ ] **Step 1: Write the failing browsing tests**

```js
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
      media: [{ fileId: 8, fileUrl: 'https://example.com/reward-8.jpg' }]
    })
  );

  const { router, wrapper } = await renderRoute('/rewards/1');
  const redeemButton = wrapper.findAll('button').find((button) => button.text() === '立即兑换');

  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('年度积分兑换奖品。');

  await redeemButton.trigger('click');
  expect(router.currentRoute.value.fullPath).toBe('/rewards/1/redeem');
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: FAIL because the reward pages and formatting helpers do not exist yet.

- [ ] **Step 3: Add reward status formatting helpers**

```js
const rewardExchangeStatusLabels = {
  ended: '已结束',
  exchangeable: '可兑换',
  insufficient_points: '积分不足',
  not_started: '未开始',
  out_of_stock: '库存不足'
};

const redemptionStatusLabels = {
  approved: '待发货',
  pending: '待审核',
  rejected: '已驳回',
  shipped: '已发货'
};

export function formatRewardExchangeStatus(value, fallback = '') {
  return rewardExchangeStatusLabels[value] ?? fallback || value || '';
}

export function formatRewardRedemptionStatus(value, fallback = '') {
  return redemptionStatusLabels[value] ?? fallback || value || '';
}
```

- [ ] **Step 4: Implement the reward list and detail pages**

```vue
<template>
  <MobilePage eyebrow="Member Rewards" title="奖品列表" subtitle="浏览当前可兑换奖品和兑换状态。">
    <div class="reward-filters" aria-label="奖品状态筛选">
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['reward-filter', { 'is-active': filter.value === activeStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="errorMessage" class="reward-error">{{ errorMessage }}</p>
    <div v-else-if="!rewards.length" class="reward-empty">暂无奖品。</div>

    <article
      v-for="item in rewards"
      :key="item.rewardId"
      class="reward-card"
      @click="router.push(`/rewards/${item.rewardId}`)"
    >
      <p class="reward-card__name">{{ item.name }}</p>
      <p class="reward-card__meta">{{ item.pointsCost }} 积分 · 库存 {{ item.availableStock }}</p>
      <p class="reward-card__status">{{ formatRewardExchangeStatus(item.exchangeStatus, item.exchangeStatusText) }}</p>
    </article>
  </MobilePage>
</template>
```

```vue
<template>
  <MobilePage eyebrow="Member Rewards" :title="reward?.name ?? '奖品详情'" subtitle="查看奖品信息与兑换限制。">
    <p v-if="errorMessage" class="reward-detail__error">{{ errorMessage }}</p>
    <div v-else-if="!reward" class="reward-detail__empty">未找到奖品信息。</div>
    <template v-else>
      <section class="reward-detail__panel">
        <p>{{ reward.description }}</p>
        <p>{{ reward.pointsCost }} 积分</p>
        <p>库存 {{ reward.availableStock }}</p>
      </section>

      <section class="reward-detail__panel">
        <h2>奖品图集</h2>
        <p v-if="!reward.media?.length">暂无图集</p>
        <a
          v-for="item in reward.media ?? []"
          :key="item.fileId ?? item.fileUrl"
          :href="item.fileUrl"
          target="_blank"
          rel="noreferrer"
        >
          {{ item.fileUrl }}
        </a>
      </section>

      <p v-if="!reward.canRedeem" class="reward-detail__disabled">
        {{ reward.redeemDisabledReason || '当前不可兑换' }}
      </p>
      <button v-else type="button" @click="router.push(`/rewards/${reward.rewardId}/redeem`)">
        立即兑换
      </button>
    </template>
  </MobilePage>
</template>
```

- [ ] **Step 5: Re-run the browsing tests**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: PASS for reward browsing and non-redeemable-state tests.

## Task 3: Add Reward Redemption Form Page

**Files:**
- Create: `frontend/src/modules/member/points/member-reward-redeem-page.vue`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`

- [ ] **Step 1: Write the failing redemption-form tests**

```js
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
        receiverName: '张三',
        receiverMobile: '13900000002',
        receiverProvince: '上海市',
        receiverCity: '上海市',
        receiverDistrict: '浦东新区',
        receiverAddress: '世纪大道100号'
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
  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/member/reward-redemptions',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(expect.objectContaining({
        rewardItemId: 1,
        receiverName: '张三'
      }))
    })
  );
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: FAIL because the redemption form page does not exist yet.

- [ ] **Step 3: Implement the redemption form page**

```vue
<template>
  <MobilePage eyebrow="Member Rewards" :title="reward?.name ?? '兑换申请'" subtitle="填写收货信息并提交兑换申请。">
    <p v-if="errorMessage" class="redeem-page__error">{{ errorMessage }}</p>
    <div v-else-if="loading">正在加载奖品信息...</div>
    <div v-else-if="!reward">未找到奖品信息。</div>
    <div v-else-if="!reward.canRedeem" class="redeem-page__blocked">
      {{ reward.redeemDisabledReason || '当前不可兑换' }}
    </div>
    <form v-else class="redeem-form" @submit.prevent="handleSubmit">
      <input v-model="form.quantity" min="1" name="quantity" type="number" />
      <input v-model="form.receiverName" name="receiverName" type="text" />
      <input v-model="form.receiverMobile" name="receiverMobile" type="text" />
      <input v-model="form.receiverProvince" name="receiverProvince" type="text" />
      <input v-model="form.receiverCity" name="receiverCity" type="text" />
      <input v-model="form.receiverDistrict" name="receiverDistrict" type="text" />
      <textarea v-model="form.receiverAddress" name="receiverAddress" />
      <textarea v-model="form.remark" name="remark" />
      <p v-if="submitError" class="redeem-form__error">{{ submitError }}</p>
      <button :disabled="submitting" type="submit">
        {{ submitting ? '提交中...' : '提交兑换' }}
      </button>
    </form>
  </MobilePage>
</template>
```

```js
async function handleSubmit() {
  submitError.value = '';

  try {
    const payload = await memberApi.createRewardRedemption({
      quantity: Number(form.quantity) || 1,
      receiverAddress: form.receiverAddress,
      receiverCity: form.receiverCity,
      receiverDistrict: form.receiverDistrict,
      receiverMobile: form.receiverMobile,
      receiverName: form.receiverName,
      receiverProvince: form.receiverProvince,
      remark: form.remark,
      rewardItemId: Number(route.params.rewardId)
    });

    router.push(`/reward-redemptions/${payload.redemptionId}`);
  } catch (error) {
    submitError.value = error.message;
  }
}
```

- [ ] **Step 4: Re-run the redemption-form tests**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: PASS for success redirect and blocked-state coverage.

## Task 4: Add Reward Redemptions List and Detail Pages

**Files:**
- Create: `frontend/src/modules/member/points/member-reward-redemptions-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-redemption-detail-page.vue`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`

- [ ] **Step 1: Write the failing redemption-record tests**

```js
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
        receiverName: '李四',
        receiverMobile: '13900000003',
        receiverProvince: '上海市',
        receiverCity: '上海市',
        receiverDistrict: '徐汇区',
        receiverAddress: '漕溪北路88号'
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
  expect(wrapper.text()).toContain('顺丰');
  expect(wrapper.text()).toContain('审核通过');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: FAIL because the redemption records pages do not exist yet.

- [ ] **Step 3: Implement the redemptions list page**

```vue
<template>
  <MobilePage eyebrow="Member Rewards" title="兑换记录" subtitle="查看当前兑换申请和处理状态。">
    <div class="redemption-filters" aria-label="兑换记录筛选">
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['redemption-filter', { 'is-active': filter.value === activeStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="errorMessage" class="redemption-error">{{ errorMessage }}</p>
    <div v-else-if="!items.length" class="redemption-empty">暂无兑换记录。</div>

    <article
      v-for="item in items"
      :key="item.redemptionId"
      class="redemption-card"
      @click="router.push(`/reward-redemptions/${item.redemptionId}`)"
    >
      <p>{{ item.rewardName }}</p>
      <p>{{ item.pointsCost }} 积分</p>
      <p>{{ formatRewardRedemptionStatus(item.status, item.statusText) }}</p>
    </article>
  </MobilePage>
</template>
```

- [ ] **Step 4: Implement the redemption detail page**

```vue
<template>
  <MobilePage eyebrow="Member Rewards" :title="detail?.reward?.name ?? '兑换详情'" subtitle="查看兑换申请详情与物流进度。">
    <p v-if="errorMessage" class="redemption-detail__error">{{ errorMessage }}</p>
    <div v-else-if="!detail" class="redemption-detail__empty">未找到兑换记录。</div>
    <template v-else>
      <section class="redemption-detail__panel">
        <p>兑换单号：{{ detail.redeemNo }}</p>
        <p>状态：{{ formatRewardRedemptionStatus(detail.status, detail.statusText) }}</p>
        <p>积分消耗：{{ detail.pointsCost }}</p>
      </section>

      <section class="redemption-detail__panel">
        <h2>收货信息</h2>
        <p>{{ detail.receiver?.receiverName }}</p>
        <p>{{ detail.receiver?.receiverMobile }}</p>
        <p>{{ detail.receiver?.receiverProvince }}{{ detail.receiver?.receiverCity }}{{ detail.receiver?.receiverDistrict }}{{ detail.receiver?.receiverAddress }}</p>
      </section>

      <section class="redemption-detail__panel">
        <h2>物流信息</h2>
        <p v-if="!detail.shipping">暂无物流信息</p>
        <template v-else>
          <p>{{ detail.shipping.company }}</p>
          <p>{{ detail.shipping.trackingNo }}</p>
        </template>
      </section>

      <section class="redemption-detail__panel">
        <h2>处理日志</h2>
        <p v-if="!detail.logs?.length">暂无处理日志</p>
        <article v-for="item in detail.logs ?? []" :key="item.id">
          <p>{{ item.message }}</p>
          <p>{{ item.createdAt }}</p>
        </article>
      </section>
    </template>
  </MobilePage>
</template>
```

- [ ] **Step 5: Re-run the redemption-record tests**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: PASS for status filtering and redemption-detail rendering.

## Task 5: Run Full Frontend Verification

**Files:**
- Modify: `frontend/src/api/member.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/points/points-center-page.vue`
- Modify: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- Modify: `frontend/src/shared/utils/format.js`
- Create: `frontend/src/modules/member/points/member-reward-list-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-detail-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-redeem-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-redemptions-page.vue`
- Create: `frontend/src/modules/member/points/member-reward-redemption-detail-page.vue`

- [ ] **Step 1: Run the focused points test suite**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
Expected: PASS with the new reward and redemption coverage included.

- [ ] **Step 2: Run the full frontend test suite**

Run: `npm --workspace frontend run test`
Expected: PASS for all suites; note but do not treat as a failure any pre-existing jsdom navigation stderr if the suite itself passes.

- [ ] **Step 3: Run lint**

Run: `npm --workspace frontend run lint`
Expected: PASS with no new lint errors.

- [ ] **Step 4: Run the frontend build**

Run: `npm --workspace frontend run build`
Expected: PASS and produce a production bundle successfully.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/api/member.js frontend/src/router/index.js frontend/src/modules/member/points/points-center-page.vue frontend/src/modules/member/points/__tests__/points-center-page.test.js frontend/src/shared/utils/format.js frontend/src/modules/member/points/member-reward-list-page.vue frontend/src/modules/member/points/member-reward-detail-page.vue frontend/src/modules/member/points/member-reward-redeem-page.vue frontend/src/modules/member/points/member-reward-redemptions-page.vue frontend/src/modules/member/points/member-reward-redemption-detail-page.vue
git commit -m "feat: add member reward redemption flow"
```
