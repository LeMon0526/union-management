# 管理员反馈审核前端闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为管理员补齐按活动查看反馈、查看反馈详情与执行通过/驳回的前端闭环，并保持管理员受控路由守卫。

**Architecture:** 延续当前前端的轻量结构，在 `api/admin.js` 扩展管理员反馈接口，在 `router/index.js` 新增受保护路由，在 `modules/admin/feedback` 下新增列表页与详情页，并在活动管理页增加“反馈管理”入口。所有新增行为先补前端测试，再写最小实现通过测试。

**Tech Stack:** Vue 3、现有自定义 Router、Vitest、@vue/test-utils、Vite

---

## 文件结构

### 计划修改文件

- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/admin/activity/admin-activities-page.vue`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

### 计划新增文件

- Create: `frontend/src/modules/admin/feedback/admin-activity-feedbacks-page.vue`
- Create: `frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue`
- Create: `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

---

### Task 1: 扩展管理员反馈 API

**Files:**
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: 写出管理员反馈 API 的失败测试**

在 `frontend/src/modules/member/activity/__tests__/activity-pages.test.js` 追加以下测试：

```js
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: FAIL，提示 `getActivityFeedbacks`、`getFeedbackDetail` 或 `rejectFeedback` 未定义。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/api/admin.js` 增加方法：

```js
export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getActivityFeedbacks: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/feedbacks`, { params: query }),
    getFeedbackDetail: (feedbackId) => request(`/api/admin/feedbacks/${feedbackId}`),
    approveFeedback: (feedbackId) =>
      request(`/api/admin/feedbacks/${feedbackId}/approve`, {
        method: 'POST'
      }),
    rejectFeedback: (feedbackId, body) =>
      request(`/api/admin/feedbacks/${feedbackId}/reject`, {
        body,
        method: 'POST'
      }),
    getRewards: (query = {}) => request('/api/admin/rewards', { params: query }),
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
      }),
    shipRewardRedemption: (redemptionId, body) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/ship`, {
        body,
        method: 'POST'
      })
  };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/api/admin.js frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "feat: extend admin feedback api"
```

---

### Task 2: 新增反馈管理路由与活动页入口

**Files:**
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/admin/activity/admin-activities-page.vue`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`

- [ ] **Step 1: 写出路由守卫与活动页入口的失败测试**

在 `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js` 追加以下测试：

```js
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
        }
      ]
    })
  );

  const { wrapper } = await renderRoute('/admin/activities', { userId: '1' });
  const feedbackLink = wrapper.find('a[href="/admin/activities/3/feedbacks"]');

  expect(wrapper.text()).toContain('反馈管理');
  expect(feedbackLink.exists()).toBe(true);
});
```

在 `frontend/src/modules/member/profile/__tests__/me-page.test.js` 追加以下测试：

```js
test('redirects non-admin users away from admin activity feedback routes', async () => {
  const { router } = await renderRoute('/activities', { userId: '2' });

  await router.push('/admin/activities/3/feedbacks');
  expect(router.currentRoute.value.fullPath).toBe('/me');

  await router.push('/admin/feedbacks/3');
  expect(router.currentRoute.value.fullPath).toBe('/me');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: FAIL，提示活动页没有“反馈管理”入口。

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: FAIL，提示新增路由未注册或守卫未命中。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/router/index.js` 增加导入和路由：

```js
import AdminActivityFeedbacksPage from '../modules/admin/feedback/admin-activity-feedbacks-page.vue';
import AdminFeedbackDetailPage from '../modules/admin/feedback/admin-feedback-detail-page.vue';
```

```js
{
  component: AdminActivityFeedbacksPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/activities/:activityId/feedbacks'
},
{
  component: AdminFeedbackDetailPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/feedbacks/:feedbackId'
}
```

在 `frontend/src/modules/admin/activity/admin-activities-page.vue` 每个活动卡片增加链接：

```vue
<RouterLink
  class="admin-activity-card__link"
  :to="`/admin/activities/${item.activityId}/feedbacks`"
>
  反馈管理
</RouterLink>
```

并补基础样式：

```css
.admin-activity-card__link {
  color: #1d4ed8;
  font-weight: 600;
  text-decoration: none;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/router/index.js frontend/src/modules/admin/activity/admin-activities-page.vue frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js frontend/src/modules/member/profile/__tests__/me-page.test.js
git commit -m "feat: add admin feedback routes"
```

---

### Task 3: 实现管理员活动反馈列表页

**Files:**
- Create: `frontend/src/modules/admin/feedback/admin-activity-feedbacks-page.vue`
- Create: `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

- [ ] **Step 1: 写出反馈列表页的失败测试**

创建 `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`，写入以下测试：

```js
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
      'http://localhost:3000/api/admin/activities/1/feedbacks?page=1&pageSize=10',
      expect.any(Object)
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
      'http://localhost:3000/api/admin/activities/1/feedbacks?page=1&pageSize=10&reviewStatus=rejected',
      expect.any(Object)
    );
  });

  test('renders empty state for empty activity feedbacks', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(createJsonResponse({ items: [] }));

    const { wrapper } = await renderRoute('/admin/activities/1/feedbacks', { userId: '1' });

    expect(wrapper.text()).toContain('暂无反馈');
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

Expected: FAIL，提示页面或路由组件不存在。

- [ ] **Step 3: 写最小实现**

创建 `frontend/src/modules/admin/feedback/admin-activity-feedbacks-page.vue`：

```vue
<template>
  <MobilePage
    eyebrow="Admin Feedback"
    title="活动反馈"
    subtitle="查看当前活动下的反馈提交与审核状态。"
  >
    <div
      class="admin-feedbacks-page__filters"
      aria-label="反馈状态筛选"
    >
      <button
        v-for="filter in reviewStatusFilters"
        :key="filter.value || 'all'"
        :class="['admin-feedbacks-page__filter', { 'is-active': filter.value === selectedReviewStatus }]"
        type="button"
        @click="handleReviewStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="loading"
      class="admin-feedbacks-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-feedbacks-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!feedbacks.length"
      description="当前活动还没有反馈记录。"
      title="暂无反馈"
    />

    <article
      v-for="item in feedbacks"
      v-else
      :key="item.feedbackId"
      class="admin-feedback-card"
    >
      <div class="admin-feedback-card__header">
        <div>
          <p class="admin-feedback-card__name">
            {{ item.userName }}
          </p>
          <p class="admin-feedback-card__meta">
            {{ item.departmentName || '未填写部门' }}
          </p>
        </div>
        <StatusBadge :tone="resolveReviewTone(item.reviewStatus)">
          {{ formatFeedbackReviewStatus(item.reviewStatus) }}
        </StatusBadge>
      </div>

      <p class="admin-feedback-card__meta">
        版本 {{ item.revisionNo || 1 }} · {{ formatDateTime(item.submittedAt) }}
      </p>
      <p class="admin-feedback-card__meta">
        积分发放：{{ formatGrantStatus(item.pointsGrantStatus) }}
      </p>
      <p class="admin-feedback-card__meta">
        积分冲减：{{ formatReversalStatus(item.pointsReversalStatus) }}
      </p>
      <p
        v-if="item.rejectReason"
        class="admin-feedback-card__meta"
      >
        驳回原因：{{ item.rejectReason }}
      </p>
      <RouterLink
        class="admin-feedback-card__link"
        :to="`/admin/feedbacks/${item.feedbackId}`"
      >
        查看详情
      </RouterLink>
    </article>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import { RouterLink } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import StatusBadge from '../../../shared/components/status-badge.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const reviewStatusFilters = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' }
];

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const activityId = computed(() => props.route?.params?.activityId);
const feedbacks = ref([]);
const errorMessage = ref('');
const loading = ref(true);
const selectedReviewStatus = ref('');

async function loadFeedbacks(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    feedbacks.value = [];
    errorMessage.value = '';
    loading.value = false;
    return;
  }

  loading.value = true;
  errorMessage.value = '';

  try {
    const query = {
      page: 1,
      pageSize: 10
    };

    if (selectedReviewStatus.value) {
      query.reviewStatus = selectedReviewStatus.value;
    }

    const response = await adminApi.getActivityFeedbacks(targetActivityId, query);
    feedbacks.value = response?.items ?? [];
  } catch (error) {
    errorMessage.value = error.message;
    feedbacks.value = [];
  } finally {
    loading.value = false;
  }
}

async function handleReviewStatusChange(value) {
  if (value === selectedReviewStatus.value) {
    return;
  }

  selectedReviewStatus.value = value;
  await loadFeedbacks();
}

function resolveReviewTone(value) {
  if (value === 'approved') {
    return 'success';
  }

  if (value === 'rejected') {
    return 'danger';
  }

  return 'warning';
}

function formatGrantStatus(value) {
  return value === 'granted' ? '已发放' : '未发放';
}

function formatReversalStatus(value) {
  return value === 'reversed' ? '已冲减' : '未冲减';
}

onMounted(loadFeedbacks);
watch(activityId, (nextActivityId, previousActivityId) => {
  selectedReviewStatus.value = '';

  if (nextActivityId && nextActivityId !== previousActivityId) {
    void loadFeedbacks(nextActivityId);
  }
});
</script>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/feedback/admin-activity-feedbacks-page.vue frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js
git commit -m "feat: add admin activity feedback list page"
```

---

### Task 4: 实现管理员反馈详情页与审核动作

**Files:**
- Create: `frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue`
- Modify: `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

- [ ] **Step 1: 写出反馈详情页与动作的失败测试**

在 `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js` 追加：

```js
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
            logId: 1,
            action: 'resubmit',
            remark: '会员重新提交反馈',
            createdAt: '2026-04-01 11:00:00'
          }
        ]
      })
    );

    const { wrapper } = await renderRoute('/admin/feedbacks/3', { userId: '1' });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/admin/feedbacks/3',
      expect.any(Object)
    );
    expect(wrapper.text()).toContain('现场讲解清楚，收获很大。');
    expect(wrapper.text()).toContain('李四');
    expect(wrapper.text()).toContain('通过');
    expect(wrapper.text()).toContain('提交驳回');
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
    await flushUi();

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      'http://localhost:3000/api/admin/feedbacks/3/approve',
      expect.objectContaining({
        method: 'POST'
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

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      'http://localhost:3000/api/admin/feedbacks/3/reject',
      expect.objectContaining({
        body: JSON.stringify({
          reason: '请补充更具体的现场内容'
        }),
        method: 'POST'
      })
    );
    expect(wrapper.text()).toContain('已驳回');
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

Expected: FAIL，提示详情页组件不存在或动作按钮缺失。

- [ ] **Step 3: 写最小实现**

创建 `frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue`：

```vue
<template>
  <MobilePage
    eyebrow="Admin Feedback"
    :title="detail?.activity?.title ?? '反馈详情'"
    subtitle="查看反馈内容并处理审核。"
  >
    <p
      v-if="errorMessage"
      class="admin-feedback-detail__error"
    >
      {{ errorMessage }}
    </p>
    <p
      v-else-if="loading"
      class="admin-feedback-detail__loading"
    >
      加载中
    </p>
    <p
      v-else-if="!detail"
      class="admin-feedback-detail__empty"
    >
      未找到反馈记录。
    </p>

    <template v-else>
      <section class="admin-feedback-detail__panel">
        <p class="admin-feedback-detail__row">
          <span>审核状态</span>
          <strong>{{ formatFeedbackReviewStatus(detail.reviewStatus) }}</strong>
        </p>
        <p class="admin-feedback-detail__row">
          <span>提交时间</span>
          <strong>{{ formatDateTime(detail.submittedAt) || '--' }}</strong>
        </p>
        <p class="admin-feedback-detail__row">
          <span>版本号</span>
          <strong>{{ detail.revisionNo || 1 }}</strong>
        </p>
        <p
          v-if="detail.rejectReason"
          class="admin-feedback-detail__reason"
        >
          驳回原因：{{ detail.rejectReason }}
        </p>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          会员信息
        </h2>
        <p class="admin-feedback-detail__text">
          {{ detail.member?.name || '未知会员' }}
        </p>
        <p class="admin-feedback-detail__text">
          {{ detail.member?.departmentName || '未填写部门' }}
        </p>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          反馈内容
        </h2>
        <p class="admin-feedback-detail__text">
          {{ detail.content || '暂无文字反馈。' }}
        </p>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          图片
        </h2>
        <p
          v-if="!detail.images?.length"
          class="admin-feedback-detail__text"
        >
          未提交图片
        </p>
        <a
          v-for="image in detail.images ?? []"
          v-else
          :key="image.fileId || image.url"
          class="admin-feedback-detail__asset-link"
          :href="image.url"
          rel="noreferrer"
          target="_blank"
        >
          {{ image.url }}
        </a>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          视频
        </h2>
        <p
          v-if="!detail.videos?.length"
          class="admin-feedback-detail__text"
        >
          未提交视频
        </p>
        <a
          v-for="video in detail.videos ?? []"
          v-else
          :key="video.fileId || video.url"
          class="admin-feedback-detail__asset-link"
          :href="video.url"
          rel="noreferrer"
          target="_blank"
        >
          {{ video.url }}
        </a>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          积分记录
        </h2>
        <p class="admin-feedback-detail__text">
          发放：{{ formatPointsRecord(detail.pointsGrantRecord) }}
        </p>
        <p class="admin-feedback-detail__text">
          冲减：{{ formatPointsRecord(detail.pointsReversalRecord) }}
        </p>
      </section>

      <section class="admin-feedback-detail__panel">
        <h2 class="admin-feedback-detail__section-title">
          审核日志
        </h2>
        <p
          v-if="!detail.reviewLogs?.length"
          class="admin-feedback-detail__text"
        >
          暂无审核日志
        </p>
        <article
          v-for="log in detail.reviewLogs ?? []"
          v-else
          :key="log.logId || `${log.action}-${log.createdAt}`"
          class="admin-feedback-detail__log"
        >
          <p class="admin-feedback-detail__text">
            {{ log.remark || log.action || '--' }}
          </p>
          <p class="admin-feedback-detail__log-time">
            {{ formatDateTime(log.createdAt) || log.createdAt || '--' }}
          </p>
        </article>
      </section>

      <section
        v-if="detail.reviewStatus === 'pending'"
        class="admin-feedback-detail__panel"
      >
        <h2 class="admin-feedback-detail__section-title">
          审核操作
        </h2>
        <div class="admin-feedback-detail__actions">
          <button
            class="admin-feedback-detail__primary-button"
            type="button"
            :disabled="submitting"
            @click="handleApprove"
          >
            通过
          </button>
        </div>
        <p
          v-if="actionErrorMessage"
          class="admin-feedback-detail__action-error"
        >
          {{ actionErrorMessage }}
        </p>
        <label class="admin-feedback-detail__field">
          <span>驳回原因</span>
          <textarea
            v-model="rejectReason"
            class="admin-feedback-detail__textarea"
            :disabled="submitting"
            placeholder="请输入驳回原因"
            rows="3"
          />
        </label>
        <div class="admin-feedback-detail__actions">
          <button
            class="admin-feedback-detail__danger-button"
            type="button"
            :disabled="submitting"
            @click="handleReject"
          >
            提交驳回
          </button>
        </div>
      </section>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const feedbackId = computed(() => props.route?.params?.feedbackId);
const detail = ref(null);
const errorMessage = ref('');
const actionErrorMessage = ref('');
const loading = ref(true);
const rejectReason = ref('');
const submitting = ref(false);

async function loadDetail(targetFeedbackId = feedbackId.value) {
  if (!targetFeedbackId) {
    detail.value = null;
    errorMessage.value = '';
    loading.value = false;
    return;
  }

  loading.value = true;
  errorMessage.value = '';

  try {
    detail.value = await adminApi.getFeedbackDetail(targetFeedbackId);
  } catch (error) {
    errorMessage.value = error.message;
    detail.value = null;
  } finally {
    loading.value = false;
  }
}

async function withSubmit(action) {
  if (submitting.value) {
    return;
  }

  submitting.value = true;
  actionErrorMessage.value = '';

  try {
    await action();
    await loadDetail();
  } catch (error) {
    actionErrorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}

async function handleApprove() {
  if (!feedbackId.value) {
    return;
  }

  await withSubmit(() => adminApi.approveFeedback(feedbackId.value));
}

async function handleReject() {
  if (!feedbackId.value) {
    return;
  }

  if (!rejectReason.value.trim()) {
    actionErrorMessage.value = '请填写驳回原因';
    return;
  }

  await withSubmit(() =>
    adminApi.rejectFeedback(feedbackId.value, {
      reason: rejectReason.value.trim()
    })
  );
}

function formatPointsRecord(record) {
  if (!record) {
    return '无';
  }

  return `${record.points ?? '--'} 分 · ${formatDateTime(record.createdAt) || '--'}`;
}

onMounted(loadDetail);
watch(feedbackId, (nextFeedbackId, previousFeedbackId) => {
  rejectReason.value = '';
  actionErrorMessage.value = '';

  if (nextFeedbackId && nextFeedbackId !== previousFeedbackId) {
    void loadDetail(nextFeedbackId);
  }
});
</script>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js
git commit -m "feat: add admin feedback review page"
```

---

### Task 5: 全量前端验证与文档回写

**Files:**
- Modify: `README.md`

- [ ] **Step 1: 补 README 当前前端页面说明**

将 `README.md` 中“当前前端已实现页面”更新为包含管理员反馈页面：

```md
当前前端已实现页面：

- 会员端：`/activities`、`/my-activities`、`/activities/:activityId`、`/activities/:activityId/feedback/write`、`/activities/:activityId/feedback`、`/points`、`/rewards`、`/rewards/:rewardId`、`/rewards/:rewardId/redeem`、`/reward-redemptions`、`/reward-redemptions/:id`、`/me`
- 管理员端：`/admin/activities`、`/admin/activities/:activityId/feedbacks`、`/admin/feedbacks/:feedbackId`、`/admin/rewards`、`/admin/reward-redemptions`、`/admin/reward-redemptions/:id`
```

- [ ] **Step 2: 运行新增页面测试**

Run: `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

Expected: PASS

- [ ] **Step 3: 运行受影响前端测试**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 4: 运行前端全量测试**

Run: `npm --workspace frontend run test`

Expected: PASS，所有前端测试文件通过。

- [ ] **Step 5: 运行前端 lint**

Run: `npm --workspace frontend run lint`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add README.md frontend/src/api/admin.js frontend/src/router/index.js frontend/src/modules/admin/activity/admin-activities-page.vue frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js frontend/src/modules/member/profile/__tests__/me-page.test.js frontend/src/modules/member/activity/__tests__/activity-pages.test.js frontend/src/modules/admin/feedback/admin-activity-feedbacks-page.vue frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js
git commit -m "feat: add admin feedback review pages"
```
