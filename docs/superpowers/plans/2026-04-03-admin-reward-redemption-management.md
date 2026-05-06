# Admin Reward Redemption Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the admin reward-redemption management flow so admins can browse redemption requests, inspect one request in detail, and approve or reject it without exposing shipping workflows.

**Architecture:** Extend the existing admin frontend slice with two route-backed pages under `frontend/src/modules/admin/reward-redemption/`, keep route protection in the current custom router, and add focused admin API methods for reward-redemption list, detail, approve, and reject. Reuse the existing `MobilePage`, `EmptyState`, `StatusBadge`, session store, and Vitest router integration pattern already used by the admin activities page.

**Tech Stack:** Vue 3, custom router, native fetch API client, Vitest, Vue Test Utils

---

## File Map

### Create

- `frontend/src/modules/admin/reward-redemption/admin-reward-redemptions-page.vue`
- `frontend/src/modules/admin/reward-redemption/admin-reward-redemption-detail-page.vue`

### Modify

- `frontend/src/api/admin.js`
- `frontend/src/router/index.js`
- `frontend/src/modules/member/profile/me-page.vue`
- `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- `frontend/src/shared/utils/format.js`

## Task 1: Extend Admin API, Router, and Admin Entry

**Files:**
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/profile/me-page.vue`
- Test: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: Write the failing tests for admin reward-redemption API methods and admin entry navigation**

```js
test('creates admin reward-redemption requests with status filters', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));
  const api = createAdminApi({
    fetchImpl: fetchSpy,
    getUserId: () => '1'
  });

  await api.getRewardRedemptions({
    page: 1,
    pageSize: 10,
    status: 'pending'
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    '/api/admin/reward-redemptions?page=1&pageSize=10&status=pending',
    expect.any(Object)
  );
});

test('shows the reward-redemption admin entry for admins', async () => {
  const { wrapper } = await renderRoute('/me', { userId: '1' });

  expect(wrapper.text()).toContain('活动管理中心');
  expect(wrapper.text()).toContain('兑换处理中心');
});

test('redirects non-admin users away from /admin/reward-redemptions', async () => {
  const { router } = await renderRoute('/admin/reward-redemptions', { userId: '2' });

  expect(router.currentRoute.value.fullPath).toBe('/me');
});
```

- [ ] **Step 2: Run the admin route test file to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: FAIL because the admin reward-redemption API, route, and admin entry do not exist yet.

- [ ] **Step 3: Add the admin reward-redemption API methods**

```js
export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getRewardRedemptions: (query = {}) =>
      request('/api/admin/reward-redemptions', { params: query }),
    getRewardRedemptionDetail: (redemptionId) =>
      request(`/api/admin/reward-redemptions/${redemptionId}`),
    approveRewardRedemption: (redemptionId) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/approve`, {
        method: 'POST'
      }),
    rejectRewardRedemption: (redemptionId, body) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/reject`, {
        body,
        method: 'POST'
      })
  };
}
```

- [ ] **Step 4: Add admin reward-redemption routes and admin entry links**

```js
{
  component: AdminRewardRedemptionsPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/reward-redemptions'
},
{
  component: AdminRewardRedemptionDetailPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/reward-redemptions/:id'
}
```

```vue
<RouterLink
  v-if="currentUser?.isAdmin"
  class="me-page__admin-entry me-page__admin-entry--secondary"
  to="/admin/reward-redemptions"
>
  兑换处理中心
</RouterLink>
```

- [ ] **Step 5: Re-run the admin route test file**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: PASS for the new API and guard-entry tests, while the route targets can still be placeholders.

## Task 2: Add Shared Redemption Status Formatting and Admin List Page

**Files:**
- Create: `frontend/src/modules/admin/reward-redemption/admin-reward-redemptions-page.vue`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/shared/utils/format.js`
- Test: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: Write the failing tests for the admin reward-redemption list page**

```js
test('loads admin reward redemptions with the default pending-friendly filter set', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [
          {
            redemptionId: 3,
            redeemNo: 'DH20260403001',
            userName: '张敏',
            rewardName: '工会保温杯',
            quantity: 1,
            pointsCost: 20,
            status: 'pending',
            appliedAt: '2026-04-03 10:00:00'
          }
        ],
        page: 1,
        pageSize: 10,
        total: 1
      })
    );

  const { wrapper } = await renderRoute('/admin/reward-redemptions', { userId: '1' });

  expect(wrapper.text()).toContain('兑换处理');
  expect(wrapper.text()).toContain('张敏');
  expect(wrapper.text()).toContain('工会保温杯');
  expect(wrapper.text()).toContain('待审核');
  expect(globalThis.fetch).toHaveBeenCalledWith(
    '/api/admin/reward-redemptions?page=1&pageSize=10',
    expect.any(Object)
  );
});

test('re-requests the list when the admin status filter changes', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(createJsonResponse({ items: [], page: 1, pageSize: 10, total: 0 }))
    .mockResolvedValueOnce(createJsonResponse({ items: [], page: 1, pageSize: 10, total: 0 }));

  const { wrapper } = await renderRoute('/admin/reward-redemptions', { userId: '1' });
  const rejectedButton = wrapper.findAll('button').find((button) => button.text() === '已驳回');

  await rejectedButton.trigger('click');
  await flushUi();
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions?page=1&pageSize=10&status=rejected',
    expect.any(Object)
  );
});
```

- [ ] **Step 2: Run the admin route test file to verify the new list tests fail**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: FAIL because the new admin reward-redemption list page and status formatter do not exist yet.

- [ ] **Step 3: Add reward-redemption status formatting helpers**

```js
export function formatRewardRedemptionStatus(status) {
  const labels = {
    pending: '待审核',
    approved: '已通过',
    shipped: '已发货',
    completed: '已完成',
    rejected: '已驳回'
  };

  return labels[status] ?? status ?? '';
}

export function resolveRewardRedemptionTone(status) {
  if (status === 'approved' || status === 'completed') {
    return 'success';
  }

  if (status === 'rejected') {
    return 'danger';
  }

  if (status === 'pending') {
    return 'warning';
  }

  return 'neutral';
}
```

- [ ] **Step 4: Implement the admin reward-redemption list page**

```vue
<template>
  <MobilePage eyebrow="Admin Reward Redemptions" title="兑换处理" subtitle="这里可以查看并审核积分兑换申请。">
    <div class="admin-reward-redemptions-page__filters" aria-label="兑换状态筛选">
      <button
        v-for="filter in statusFilters"
        :key="filter.value"
        :class="['admin-reward-redemptions-page__filter', { 'is-active': filter.value === selectedStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="loading" class="admin-reward-redemptions-page__loading">加载中</p>
    <p v-else-if="errorMessage" class="admin-reward-redemptions-page__error">{{ errorMessage }}</p>
    <EmptyState v-else-if="!items.length" title="暂无兑换申请" description="当前没有可展示的兑换数据。" />

    <section
      v-for="item in items"
      v-else
      :key="item.redemptionId"
      class="admin-reward-redemptions-card"
      @click="router.push(`/admin/reward-redemptions/${item.redemptionId}`)"
    >
      <div class="admin-reward-redemptions-card__header">
        <h2>{{ item.rewardName }}</h2>
        <StatusBadge :tone="resolveRewardRedemptionTone(item.status)">
          {{ formatRewardRedemptionStatus(item.status) }}
        </StatusBadge>
      </div>
      <p>{{ item.userName }}</p>
      <p>兑换数量：{{ item.quantity }}</p>
      <p>消耗积分：{{ item.pointsCost }}</p>
      <p>申请时间：{{ item.appliedAt }}</p>
    </section>
  </MobilePage>
</template>
```

- [ ] **Step 5: Re-run the admin route test file**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: PASS for the list page tests and existing admin activity tests.

## Task 3: Add Admin Reward-Redemption Detail Page and Approve/Reject Actions

**Files:**
- Create: `frontend/src/modules/admin/reward-redemption/admin-reward-redemption-detail-page.vue`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: Write the failing tests for detail rendering and review actions**

```js
test('renders reward-redemption detail and approves a pending request', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        redemptionId: 6,
        redeemNo: 'DH20260403006',
        status: 'pending',
        rejectReason: null,
        member: {
          userId: 2,
          name: '李梅',
          departmentName: '财务部'
        },
        reward: {
          rewardId: 1,
          name: '工会帆布袋',
          description: '棉质帆布袋'
        },
        receiver: {
          name: '李梅',
          mobile: '13900000009',
          province: '上海市',
          city: '上海市',
          district: '黄浦区',
          address: '南京东路88号'
        },
        pointsSpendRecord: {
          ledgerId: 11,
          points: -20,
          balanceAfter: 80,
          createdAt: '2026-04-03 09:30:00'
        },
        pointsRefundRecord: null,
        shipping: null,
        statusLogs: [{ status: 'pending', message: '提交兑换申请。', operatedAt: '2026-04-03 09:30:00' }]
      })
    )
    .mockResolvedValueOnce(createJsonResponse({ redemptionId: 6, status: 'approved' }))
    .mockResolvedValueOnce(
      createJsonResponse({
        redemptionId: 6,
        redeemNo: 'DH20260403006',
        status: 'approved',
        rejectReason: null,
        member: { userId: 2, name: '李梅', departmentName: '财务部' },
        reward: { rewardId: 1, name: '工会帆布袋', description: '棉质帆布袋' },
        receiver: { name: '李梅', mobile: '13900000009', province: '上海市', city: '上海市', district: '黄浦区', address: '南京东路88号' },
        pointsSpendRecord: { ledgerId: 11, points: -20, balanceAfter: 80, createdAt: '2026-04-03 09:30:00' },
        pointsRefundRecord: null,
        shipping: null,
        statusLogs: [{ status: 'approved', message: '兑换申请审核通过。', operatedAt: '2026-04-03 09:40:00' }]
      })
    );

  const { wrapper } = await renderRoute('/admin/reward-redemptions/6', { userId: '1' });
  const approveButton = wrapper.findAll('button').find((button) => button.text() === '通过');

  await approveButton.trigger('click');
  await flushUi();
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/6/approve',
    expect.objectContaining({ method: 'POST' })
  );
  expect(wrapper.text()).toContain('已通过');
});

test('requires a reject reason before rejecting and refreshes detail after reject', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        redemptionId: 7,
        redeemNo: 'DH20260403007',
        status: 'approved',
        rejectReason: null,
        member: { userId: 2, name: '王芳', departmentName: '工会办' },
        reward: { rewardId: 1, name: '工会水杯', description: '保温杯' },
        receiver: { name: '王芳', mobile: '13900000008', province: '上海市', city: '上海市', district: '徐汇区', address: '漕溪北路18号' },
        pointsSpendRecord: { ledgerId: 12, points: -30, balanceAfter: 50, createdAt: '2026-04-03 08:00:00' },
        pointsRefundRecord: null,
        shipping: null,
        statusLogs: [{ status: 'approved', message: '兑换申请审核通过。', operatedAt: '2026-04-03 08:05:00' }]
      })
    )
    .mockResolvedValueOnce(createJsonResponse({ redemptionId: 7, status: 'rejected', pointsRefunded: 30 }))
    .mockResolvedValueOnce(
      createJsonResponse({
        redemptionId: 7,
        redeemNo: 'DH20260403007',
        status: 'rejected',
        rejectReason: '奖品批次异常，退回积分。',
        member: { userId: 2, name: '王芳', departmentName: '工会办' },
        reward: { rewardId: 1, name: '工会水杯', description: '保温杯' },
        receiver: { name: '王芳', mobile: '13900000008', province: '上海市', city: '上海市', district: '徐汇区', address: '漕溪北路18号' },
        pointsSpendRecord: { ledgerId: 12, points: -30, balanceAfter: 50, createdAt: '2026-04-03 08:00:00' },
        pointsRefundRecord: { ledgerId: 13, points: 30, balanceAfter: 80, createdAt: '2026-04-03 08:10:00' },
        shipping: null,
        statusLogs: [{ status: 'rejected', message: '奖品批次异常，退回积分。', operatedAt: '2026-04-03 08:10:00' }]
      })
    );

  const { wrapper } = await renderRoute('/admin/reward-redemptions/7', { userId: '1' });
  const rejectButton = wrapper.findAll('button').find((button) => button.text() === '驳回');

  await rejectButton.trigger('click');
  expect(wrapper.text()).toContain('请填写驳回原因');

  await wrapper.find('textarea').setValue('奖品批次异常，退回积分。');
  await rejectButton.trigger('click');
  await flushUi();
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/reward-redemptions/7/reject',
    expect.objectContaining({ method: 'POST' })
  );
  expect(wrapper.text()).toContain('已驳回');
  expect(wrapper.text()).toContain('奖品批次异常，退回积分。');
});
```

- [ ] **Step 2: Run the admin route test file to verify the detail tests fail**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: FAIL because the detail page and review actions do not exist yet.

- [ ] **Step 3: Implement the admin reward-redemption detail page**

```vue
<template>
  <MobilePage eyebrow="Admin Reward Redemption" title="兑换详情" subtitle="这里可以查看兑换结果并完成审核。">
    <p v-if="loading" class="admin-reward-redemption-detail__loading">加载中</p>
    <p v-else-if="errorMessage" class="admin-reward-redemption-detail__error">{{ errorMessage }}</p>
    <EmptyState v-else-if="!detail" title="未找到兑换申请" description="请返回兑换列表重试。" />

    <template v-else>
      <section class="admin-reward-redemption-detail__card">
        <div class="admin-reward-redemption-detail__header">
          <h2>{{ detail.reward?.name }}</h2>
          <StatusBadge :tone="resolveRewardRedemptionTone(detail.status)">
            {{ formatRewardRedemptionStatus(detail.status) }}
          </StatusBadge>
        </div>
        <p>兑换单号：{{ detail.redeemNo }}</p>
        <p>会员：{{ detail.member?.name }} / {{ detail.member?.departmentName }}</p>
        <p>收件人：{{ detail.receiver?.name }} {{ detail.receiver?.mobile }}</p>
        <p>地址：{{ receiverAddress }}</p>
        <p>积分扣减：{{ detail.pointsSpendRecord?.points }}</p>
        <p v-if="detail.pointsRefundRecord">积分退回：{{ detail.pointsRefundRecord.points }}</p>
        <p v-if="detail.rejectReason">驳回原因：{{ detail.rejectReason }}</p>
      </section>

      <section v-if="canApprove || canReject" class="admin-reward-redemption-detail__actions">
        <button v-if="canApprove" type="button" :disabled="submitting" @click="handleApprove">通过</button>
        <label v-if="canReject" class="admin-reward-redemption-detail__reject-field">
          <span>驳回原因</span>
          <textarea v-model="rejectReasonDraft" :disabled="submitting" />
        </label>
        <p v-if="rejectErrorMessage" class="admin-reward-redemption-detail__error">{{ rejectErrorMessage }}</p>
        <button v-if="canReject" type="button" :disabled="submitting" @click="handleReject">驳回</button>
      </section>
    </template>
  </MobilePage>
</template>
```

```js
const canApprove = computed(() => detail.value?.status === 'pending');
const canReject = computed(() => ['pending', 'approved'].includes(detail.value?.status));

async function handleApprove() {
  if (!detail.value || submitting.value) {
    return;
  }

  submitting.value = true;
  errorMessage.value = '';

  try {
    await adminApi.approveRewardRedemption(route.params.id);
    await loadDetail();
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}

async function handleReject() {
  if (!detail.value || submitting.value) {
    return;
  }

  if (!rejectReasonDraft.value.trim()) {
    rejectErrorMessage.value = '请填写驳回原因';
    return;
  }

  submitting.value = true;
  rejectErrorMessage.value = '';
  errorMessage.value = '';

  try {
    await adminApi.rejectRewardRedemption(route.params.id, {
      reason: rejectReasonDraft.value.trim()
    });
    await loadDetail();
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}
```

- [ ] **Step 4: Re-run the admin route test file**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: PASS for the new detail and action tests.

## Task 4: Final Regression Verification

**Files:**
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: Run the focused admin test suite**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`
Expected: PASS with the admin activity page and reward-redemption page coverage together.

- [ ] **Step 2: Run the frontend full test suite**

Run: `npm --workspace frontend run test`
Expected: PASS. Existing jsdom navigation stderr from `me-page.test.js` may still appear, but the suite must pass.

- [ ] **Step 3: Run lint**

Run: `npm --workspace frontend run lint`
Expected: PASS.

- [ ] **Step 4: Run production build**

Run: `npm --workspace frontend run build`
Expected: PASS.

## Self-Review Notes

- Spec coverage check: the plan covers admin entry, protected routes, list page, detail page, approve/reject actions, and regression verification. It intentionally excludes shipping and logistics form work.
- Placeholder scan: no `TBD`, `TODO`, or “similar to Task N” markers remain.
- Type consistency: the plan uses `reward-redemptions` for list/detail routes, `approveRewardRedemption` / `rejectRewardRedemption` for admin API methods, and `reason` as the reject payload field, matching the approved spec and current backend docs.
