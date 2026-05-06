# 管理员奖品与兑换管理前端 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为管理员补齐奖品列表、兑换列表、兑换详情与兑换动作处理的前端闭环，并保持管理员受控入口与路由守卫。

**Architecture:** 延续当前前端的轻量结构，在 `api/admin.js` 扩展管理员接口，在 `router/index.js` 增加受保护路由，在 `modules/admin/reward` 新增三个页面组件，并通过 `me-page.vue` 暴露管理员入口。所有新行为先写前端测试，再写最小实现通过测试。

**Tech Stack:** Vue 3、现有自定义 Router、Vitest、@vue/test-utils、Vite

---

## 文件结构

### 计划修改文件

- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/profile/me-page.vue`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

### 计划新增文件

- Create: `frontend/src/modules/admin/reward/admin-rewards-page.vue`
- Create: `frontend/src/modules/admin/reward/admin-reward-redemptions-page.vue`
- Create: `frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue`
- Create: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

---

### Task 1: 扩展管理员 API 与格式化工具

**Files:**
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: 写出管理员 API 的失败测试**

在 `frontend/src/modules/member/activity/__tests__/activity-pages.test.js` 追加以下测试：

```js
test('gets admin rewards with query params', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ items: [] }));
  const { createAdminApi } = await import('../../../../api/admin.js');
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

test('posts reward redemption ship payload for admin', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ ok: true }));
  const { createAdminApi } = await import('../../../../api/admin.js');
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
      method: 'POST',
      body: JSON.stringify({
        company: '顺丰',
        trackingNo: 'SF123456789'
      })
    })
  );
});

test('formats admin reward and redemption statuses', async () => {
  const formatters = await import('../../../../shared/utils/format.js');

  expect(formatters.formatAdminRewardStatus('enabled')).toBe('上架中');
  expect(formatters.formatRewardRedemptionStatus('approved')).toBe('待发货');
  expect(formatters.formatRewardRedemptionStatus('completed', '已完成')).toBe('已完成');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: FAIL，提示 `createAdminApi(...).getRewards`、`shipRewardRedemption` 或 `formatAdminRewardStatus` 未定义。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/api/admin.js` 增加方法：

```js
export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getRewards: (query = {}) => request('/api/admin/rewards', { params: query }),
    getRewardRedemptions: (query = {}) =>
      request('/api/admin/reward-redemptions', { params: query }),
    getRewardRedemptionDetail: (id) => request(`/api/admin/reward-redemptions/${id}`),
    approveRewardRedemption: (id) =>
      request(`/api/admin/reward-redemptions/${id}/approve`, { method: 'POST' }),
    shipRewardRedemption: (id, body) =>
      request(`/api/admin/reward-redemptions/${id}/ship`, {
        method: 'POST',
        body
      }),
    rejectRewardRedemption: (id, body) =>
      request(`/api/admin/reward-redemptions/${id}/reject`, {
        method: 'POST',
        body
      })
  };
}
```

在 `frontend/src/shared/utils/format.js` 增加：

```js
const adminRewardStatusLabels = {
  disabled: '已下架',
  enabled: '上架中'
};

export function formatAdminRewardStatus(value, fallback = '') {
  return adminRewardStatusLabels[value] ?? (fallback || value || '');
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/api/admin.js frontend/src/shared/utils/format.js frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "feat: extend admin rewards api"
```

---

### Task 2: 新增管理员路由与“我的”页入口

**Files:**
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/profile/me-page.vue`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`

- [ ] **Step 1: 写出路由与管理员入口的失败测试**

在 `frontend/src/modules/member/profile/__tests__/me-page.test.js` 追加：

```js
test('shows reward and redemption admin entries for admin users', async () => {
  const { wrapper } = await renderRoute('/me', { userId: '1' });

  expect(wrapper.text()).toContain('活动管理');
  expect(wrapper.text()).toContain('奖品管理');
  expect(wrapper.text()).toContain('兑换管理');
});

test('redirects non-admin users away from /admin/rewards', async () => {
  const { router } = await renderRoute('/activities', { userId: '2' });
  await router.push('/admin/rewards');

  expect(router.currentRoute.value.fullPath).toBe('/me');
});

test('redirects non-admin users away from /admin/reward-redemptions', async () => {
  const { router } = await renderRoute('/activities', { userId: '2' });
  await router.push('/admin/reward-redemptions');

  expect(router.currentRoute.value.fullPath).toBe('/me');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/profile/__tests__/me-page.test.js`

Expected: FAIL，提示页面没有新入口或新路由未注册。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/router/index.js` 增加导入和路由：

```js
import AdminRewardsPage from '../modules/admin/reward/admin-rewards-page.vue';
import AdminRewardRedemptionsPage from '../modules/admin/reward/admin-reward-redemptions-page.vue';
import AdminRewardRedemptionDetailPage from '../modules/admin/reward/admin-reward-redemption-detail-page.vue';
```

```js
{
  component: AdminRewardsPage,
  meta: { requiresAdmin: true },
  path: '/admin/rewards'
},
{
  component: AdminRewardRedemptionsPage,
  meta: { requiresAdmin: true },
  path: '/admin/reward-redemptions'
},
{
  component: AdminRewardRedemptionDetailPage,
  meta: { requiresAdmin: true },
  path: '/admin/reward-redemptions/:id'
}
```

在 `frontend/src/modules/member/profile/me-page.vue` 把单个入口改成入口组：

```vue
<section
  v-if="currentUser?.isAdmin"
  class="me-page__admin-links"
>
  <RouterLink class="me-page__admin-entry" to="/admin/activities">活动管理</RouterLink>
  <RouterLink class="me-page__admin-entry" to="/admin/rewards">奖品管理</RouterLink>
  <RouterLink class="me-page__admin-entry" to="/admin/reward-redemptions">兑换管理</RouterLink>
</section>
```

并增加基础样式使入口组正常显示。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/router/index.js frontend/src/modules/member/profile/me-page.vue frontend/src/modules/member/profile/__tests__/me-page.test.js
git commit -m "feat: add admin reward routes"
```

---

### Task 3: 实现管理员奖品列表页

**Files:**
- Create: `frontend/src/modules/admin/reward/admin-rewards-page.vue`
- Create: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

- [ ] **Step 1: 写出奖品列表页的失败测试**

在 `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js` 新增：

```js
test('loads admin rewards with status filter and renders inventory fields', async () => {
  const fetchSpy = vi.fn()
    .mockResolvedValueOnce(createJsonResponse({
      items: [
        {
          rewardId: 1,
          name: '工会保温杯',
          pointsCost: 20,
          stock: 50,
          reservedStock: 1,
          availableStock: 49,
          status: 'enabled',
          exchangeStartAt: '2026-12-01 00:00:00',
          exchangeEndAt: '2026-12-31 23:59:59'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }));

  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/rewards', { userId: '1' });

  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/admin/rewards?page=1&pageSize=10',
    expect.objectContaining({
      headers: expect.objectContaining({ 'x-user-id': '1' })
    })
  );
  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('20');
  expect(wrapper.text()).toContain('49');
  expect(wrapper.text()).toContain('上架中');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: FAIL，提示页面组件不存在或路由组件渲染失败。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/modules/admin/reward/admin-rewards-page.vue` 实现：

```vue
<template>
  <MobilePage eyebrow="Admin Rewards" title="奖品管理" subtitle="查看奖品库存与兑换开放状态。">
    <div class="admin-rewards-page__filters">
      <button
        v-for="filter in filters"
        :key="filter.value"
        :class="['admin-rewards-page__filter', { 'is-active': filter.value === selectedStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="loading">加载中</p>
    <p v-else-if="errorMessage">{{ errorMessage }}</p>
    <EmptyState v-else-if="!rewards.length" title="暂无奖品" description="当前没有奖品数据。" />

    <section v-for="item in rewards" v-else :key="item.rewardId" class="admin-reward-card">
      <h2>{{ item.name }}</h2>
      <p>积分：{{ item.pointsCost }}</p>
      <p>总库存：{{ item.stock }}</p>
      <p>占用库存：{{ item.reservedStock }}</p>
      <p>可用库存：{{ item.availableStock }}</p>
      <p>状态：{{ formatAdminRewardStatus(item.status, item.statusText) }}</p>
      <p>兑换时间：{{ formatDateTime(item.exchangeStartAt) }} - {{ formatDateTime(item.exchangeEndAt) }}</p>
    </section>
  </MobilePage>
</template>
```

脚本部分复用 `createAdminApi`、`session`、`onMounted` 和本地 `loading/error/rewards/selectedStatus` 状态。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/reward/admin-rewards-page.vue frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js
git commit -m "feat: add admin rewards page"
```

---

### Task 4: 实现管理员兑换列表页

**Files:**
- Modify: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`
- Create: `frontend/src/modules/admin/reward/admin-reward-redemptions-page.vue`

- [ ] **Step 1: 写出兑换列表页的失败测试**

在 `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js` 追加：

```js
test('loads admin reward redemptions and filters by status', async () => {
  const fetchSpy = vi.fn()
    .mockResolvedValueOnce(createJsonResponse({
      items: [
        {
          redemptionId: 1,
          redeemNo: 'RD202603310001',
          userName: '张三',
          rewardName: '工会保温杯',
          pointsCost: 20,
          quantity: 1,
          status: 'pending',
          appliedAt: '2026-03-31 10:20:00'
        }
      ],
      page: 1,
      pageSize: 10,
      total: 1
    }))
    .mockResolvedValueOnce(createJsonResponse({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0
    }));

  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions', { userId: '1' });

  expect(wrapper.text()).toContain('RD202603310001');
  expect(wrapper.text()).toContain('待审核');

  const button = wrapper.findAll('button').find((item) => item.text() === '待发货');
  await button.trigger('click');
  await flushUi();
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions?page=1&pageSize=10&status=approved',
    expect.any(Object)
  );
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: FAIL，提示兑换列表页组件不存在或列表未渲染。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/modules/admin/reward/admin-reward-redemptions-page.vue` 实现：

```vue
<template>
  <MobilePage eyebrow="Admin Rewards" title="兑换管理" subtitle="查看并处理积分兑换申请。">
    <div class="admin-redemptions-page__filters">
      <button
        v-for="filter in filters"
        :key="filter.value"
        :class="['admin-redemptions-page__filter', { 'is-active': filter.value === selectedStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="loading">加载中</p>
    <p v-else-if="errorMessage">{{ errorMessage }}</p>
    <EmptyState v-else-if="!items.length" title="暂无兑换申请" description="当前筛选下没有兑换申请。" />

    <RouterLink
      v-for="item in items"
      v-else
      :key="item.redemptionId"
      class="admin-redemptions-page__card"
      :to="`/admin/reward-redemptions/${item.redemptionId}`"
    >
      <h2>{{ item.rewardName }}</h2>
      <p>{{ item.redeemNo }}</p>
      <p>{{ item.userName }}</p>
      <p>{{ formatRewardRedemptionStatus(item.status, item.statusText) }}</p>
      <p>{{ item.pointsCost }}</p>
      <p>{{ formatDateTime(item.appliedAt) }}</p>
    </RouterLink>
  </MobilePage>
</template>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/reward/admin-reward-redemptions-page.vue frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js
git commit -m "feat: add admin reward redemptions page"
```

---

### Task 5: 实现兑换详情页与通过/发货/驳回动作

**Files:**
- Modify: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`
- Create: `frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue`

- [ ] **Step 1: 写出兑换详情页失败测试**

在 `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js` 追加：

```js
test('shows approve and reject actions for pending redemption and refreshes detail after approve', async () => {
  const fetchSpy = vi.fn()
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 1,
      redeemNo: 'RD202603310001',
      status: 'pending',
      member: { userId: 2, name: '张三' },
      reward: { rewardId: 1, name: '工会保温杯' },
      receiver: { receiverName: '张三', receiverMobile: '13900000002', receiverProvince: '上海市', receiverCity: '上海市', receiverDistrict: '浦东新区', receiverAddress: '世纪大道100号' },
      statusLogs: [],
      pointsSpendRecord: { points: 20, balanceAfter: 40 }
    }))
    .mockResolvedValueOnce(createJsonResponse({ success: true }))
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 1,
      redeemNo: 'RD202603310001',
      status: 'approved',
      member: { userId: 2, name: '张三' },
      reward: { rewardId: 1, name: '工会保温杯' },
      receiver: { receiverName: '张三', receiverMobile: '13900000002', receiverProvince: '上海市', receiverCity: '上海市', receiverDistrict: '浦东新区', receiverAddress: '世纪大道100号' },
      statusLogs: [],
      pointsSpendRecord: { points: 20, balanceAfter: 40 }
    }));

  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions/1', { userId: '1' });

  expect(wrapper.text()).toContain('通过');
  expect(wrapper.text()).toContain('驳回');

  const approveButton = wrapper.findAll('button').find((item) => item.text() === '通过');
  await approveButton.trigger('click');
  await flushUi();
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/1/approve',
    expect.objectContaining({ method: 'POST' })
  );
  expect(wrapper.text()).toContain('待发货');
});

test('submits shipping info for approved redemption', async () => {
  const fetchSpy = vi.fn()
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 1,
      redeemNo: 'RD202603310001',
      status: 'approved',
      member: { userId: 2, name: '张三' },
      reward: { rewardId: 1, name: '工会保温杯' },
      receiver: { receiverName: '张三', receiverMobile: '13900000002', receiverProvince: '上海市', receiverCity: '上海市', receiverDistrict: '浦东新区', receiverAddress: '世纪大道100号' },
      statusLogs: [],
      pointsSpendRecord: { points: 20, balanceAfter: 40 }
    }))
    .mockResolvedValueOnce(createJsonResponse({ success: true }))
    .mockResolvedValueOnce(createJsonResponse({
      redemptionId: 1,
      redeemNo: 'RD202603310001',
      status: 'shipped',
      shipping: { company: '顺丰', trackingNo: 'SF123456789' },
      member: { userId: 2, name: '张三' },
      reward: { rewardId: 1, name: '工会保温杯' },
      receiver: { receiverName: '张三', receiverMobile: '13900000002', receiverProvince: '上海市', receiverCity: '上海市', receiverDistrict: '浦东新区', receiverAddress: '世纪大道100号' },
      statusLogs: [],
      pointsSpendRecord: { points: 20, balanceAfter: 40 }
    }));

  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/reward-redemptions/1', { userId: '1' });

  await wrapper.find('input[name="company"]').setValue('顺丰');
  await wrapper.find('input[name="trackingNo"]').setValue('SF123456789');
  const shipButton = wrapper.findAll('button').find((item) => item.text() === '确认发货');
  await shipButton.trigger('click');
  await flushUi();
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/1/ship',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        company: '顺丰',
        trackingNo: 'SF123456789'
      })
    })
  );
  expect(wrapper.text()).toContain('已发货');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: FAIL，提示详情动作区不存在或按钮行为不正确。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue` 实现：

- 加载详情
- `pending` 状态渲染“通过”“驳回原因输入框”“提交驳回”
- `approved` 状态渲染物流公司、运单号输入框和“确认发货”
- 动作成功后调用 `loadDetail()` 重新拉取

关键脚本骨架：

```js
const detail = ref(null);
const loading = ref(true);
const errorMessage = ref('');
const actionErrorMessage = ref('');
const rejectReason = ref('');
const shippingCompany = ref('');
const shippingTrackingNo = ref('');

async function approve() {
  actionErrorMessage.value = '';
  await adminApi.approveRewardRedemption(redemptionId.value);
  await loadDetail(redemptionId.value);
}

async function reject() {
  if (!rejectReason.value.trim()) {
    actionErrorMessage.value = '请填写驳回原因';
    return;
  }

  actionErrorMessage.value = '';
  await adminApi.rejectRewardRedemption(redemptionId.value, {
    reason: rejectReason.value.trim()
  });
  await loadDetail(redemptionId.value);
}

async function ship() {
  if (!shippingCompany.value.trim() || !shippingTrackingNo.value.trim()) {
    actionErrorMessage.value = '请填写物流公司和运单号';
    return;
  }

  actionErrorMessage.value = '';
  await adminApi.shipRewardRedemption(redemptionId.value, {
    company: shippingCompany.value.trim(),
    trackingNo: shippingTrackingNo.value.trim()
  });
  await loadDetail(redemptionId.value);
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js
git commit -m "feat: add admin reward redemption detail actions"
```

---

### Task 6: 全量前端回归验证

**Files:**
- Test: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`
- Test: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Test: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`

- [ ] **Step 1: 运行新增管理员奖品/兑换测试**

Run: `npm --workspace frontend run test -- frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected: PASS

- [ ] **Step 2: 运行路由与管理员入口相关测试**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS

- [ ] **Step 3: 运行 API 与共享前端回归测试**

Run: `npm --workspace frontend run test -- frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 4: 运行前端完整测试**

Run: `npm --workspace frontend run test`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/reward frontend/src/router/index.js frontend/src/modules/member/profile/me-page.vue frontend/src/api/admin.js frontend/src/shared/utils/format.js frontend/src/modules/member/profile/__tests__/me-page.test.js frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "feat: add admin reward redemption management ui"
```

---

## 自检

### Spec coverage

- 管理员奖品列表：Task 3 覆盖
- 管理员兑换列表：Task 4 覆盖
- 管理员兑换详情：Task 5 覆盖
- 通过 / 发货 / 驳回动作：Task 5 覆盖
- 管理员受控入口与守卫：Task 2 覆盖
- API 扩展与格式化：Task 1 覆盖
- 前端回归验证：Task 6 覆盖

### Placeholder scan

- 未使用 `TODO`、`TBD`、`implement later`
- 每个任务都给出了具体文件、测试命令和最小实现骨架

### Type consistency

- API 方法名统一为 `getRewards`、`getRewardRedemptions`、`getRewardRedemptionDetail`
- 兑换动作方法统一为 `approveRewardRedemption`、`shipRewardRedemption`、`rejectRewardRedemption`
- 页面路径统一使用 `/admin/rewards`、`/admin/reward-redemptions`、`/admin/reward-redemptions/:id`
