# 管理员平台积分规则与积分流水前端 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为管理员补齐平台积分规则配置页和积分流水查询页，并保持管理员受控入口与路由守卫一致。

**Architecture:** 延续当前前端轻量结构，在 `frontend/src/api/admin.js` 扩展积分规则与流水接口，在 `frontend/src/router/index.js` 和 `frontend/src/modules/member/profile/me-page.vue` 接入管理员入口，在 `frontend/src/modules/admin/points` 下新增两个页面，并用一个测试文件覆盖规则页与流水页的主要交互。页面仍采用本地 `loading / error / data` 状态，不引入全局表单或消息系统。

**Tech Stack:** Vue 3、现有自定义 Router、Vitest、@vue/test-utils、Vite

---

## 实施说明

- 当前目录不是 Git 工作树，下面每个任务仍按逻辑分段给出 `git add` / `git commit` 命令，实际执行时如果环境仍不是 Git 仓库，则跳过提交步骤，只保留代码与测试变更。

## 文件结构

### 计划修改文件

- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/profile/me-page.vue`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `README.md`

### 计划新增文件

- Create: `frontend/src/modules/admin/points/admin-points-rules-page.vue`
- Create: `frontend/src/modules/admin/points/admin-points-ledger-page.vue`
- Create: `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js`

---

### Task 1: 扩展管理员积分 API

**Files:**
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js`

- [ ] **Step 1: 写出管理员积分 API 的失败测试**

在 `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js` 先放入 API 测试，复用现有 `createJsonResponse`：

```js
import { afterEach, expect, test, vi } from 'vitest';

import { createAdminApi } from '../../../../api/admin.js';
import { createJsonResponse } from '../../../../test/test-utils.js';

afterEach(() => {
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

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/admin/points/ledger?bizType=activity_feedback_reversal&dateFrom=2026-04-01&dateTo=2026-04-07&page=1&pageSize=10&userId=3',
    expect.any(Object)
  );
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: FAIL，提示 `getPointsRules`、`updatePointsRule` 或 `getPointsLedger` 未定义。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/api/admin.js` 增加 3 个方法：

```js
export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getPointsRules: () => request('/api/admin/points/rules'),
    updatePointsRule: (ruleCode, body) =>
      request(`/api/admin/points/rules/${ruleCode}`, {
        body,
        method: 'PUT'
      }),
    getPointsLedger: (query = {}) => request('/api/admin/points/ledger', { params: query }),
    getRewards: (query = {}) => request('/api/admin/rewards', { params: query }),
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

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/api/admin.js frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js
git commit -m "feat: extend admin points api"
```

---

### Task 2: 新增管理员入口与积分管理路由

**Files:**
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/profile/me-page.vue`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`

- [ ] **Step 1: 写出入口与路由守卫的失败测试**

在 `frontend/src/modules/member/profile/__tests__/me-page.test.js` 增加以下断言：

```js
test('shows points admin entries for admin users on the me page', async () => {
  const { wrapper } = await renderRoute('/me', { userId: '1' });

  expect(wrapper.text()).toContain('积分规则');
  expect(wrapper.text()).toContain('积分流水');
  expect(wrapper.find('a[href="/admin/points/rules"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/points/ledger"]').exists()).toBe(true);
});

test('redirects a member away from the admin points routes on direct load', async () => {
  window.history.replaceState(null, '', '/admin/points/rules');
  let result = await renderRoute('/admin/points/rules', { userId: '2' });

  expect(result.router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  window.history.replaceState(null, '', '/admin/points/ledger');
  result = await renderRoute('/admin/points/ledger', { userId: '2' });

  expect(result.router.currentRoute.value.fullPath).toBe('/me');
  expect(window.location.pathname).toBe('/me');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: FAIL，提示缺少管理员入口或新增路由未注册。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/router/index.js` 增加导入和受保护路由：

```js
import AdminPointsLedgerPage from '../modules/admin/points/admin-points-ledger-page.vue';
import AdminPointsRulesPage from '../modules/admin/points/admin-points-rules-page.vue';
```

```js
{
  component: AdminPointsRulesPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/points/rules'
},
{
  component: AdminPointsLedgerPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/points/ledger'
}
```

在 `frontend/src/modules/member/profile/me-page.vue` 的管理员入口区增加：

```vue
<RouterLink
  class="me-page__admin-entry"
  to="/admin/points/rules"
>
  积分规则
</RouterLink>
<RouterLink
  class="me-page__admin-entry"
  to="/admin/points/ledger"
>
  积分流水
</RouterLink>
```

先创建两个临时可渲染页面，避免路由导入报错：

```vue
<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="这里会展示管理员积分规则。"
    title="积分规则"
  />
</template>

<script setup>
import MobilePage from '../../../shared/components/mobile-page.vue';
</script>
```

```vue
<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="这里会展示管理员积分流水。"
    title="积分流水"
  />
</template>

<script setup>
import MobilePage from '../../../shared/components/mobile-page.vue';
</script>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS，既有 jsdom navigation warning 可继续忽略，只要退出码为 0。

- [ ] **Step 5: 提交**

```bash
git add frontend/src/router/index.js frontend/src/modules/member/profile/me-page.vue frontend/src/modules/member/profile/__tests__/me-page.test.js frontend/src/modules/admin/points/admin-points-rules-page.vue frontend/src/modules/admin/points/admin-points-ledger-page.vue
git commit -m "feat: add admin points routes and entries"
```

---

### Task 3: 实现平台积分规则页

**Files:**
- Modify: `frontend/src/modules/admin/points/admin-points-rules-page.vue`
- Modify: `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js`

- [ ] **Step 1: 写出积分规则页的失败测试**

在 `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js` 继续追加页面 helper 和规则页测试：

```js
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';

import { RouterView, createAppRouter } from '../../../../router/index.js';
import { session } from '../../../../shared/stores/session.js';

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
```

```js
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
        status: 'enabled'
      })
    );
  globalThis.fetch = fetchSpy;

  const { wrapper } = await renderRoute('/admin/points/rules', { userId: '1' });

  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('活动反馈');
  expect(wrapper.text()).toContain('activity_feedback');

  const inputs = wrapper.findAll('input');
  await inputs[0].setValue('20');
  await inputs[1].setValue('2');
  await wrapper.find('button[type="button"]').trigger('click');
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

  await wrapper.find('input').setValue('12');
  await wrapper.find('button[type="button"]').trigger('click');
  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('积分规则保存失败');
  expect(wrapper.find('input').element.value).toBe('12');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: FAIL，提示规则页还没有真实加载、编辑或保存行为。

- [ ] **Step 3: 写最小实现**

把 `frontend/src/modules/admin/points/admin-points-rules-page.vue` 替换为真实页面，实现以下关键结构：

```vue
<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="查看并维护平台默认积分规则。"
    title="积分规则"
  >
    <p
      v-if="loading"
      class="admin-points-rules-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-points-rules-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!ruleForms.length"
      description="当前没有积分规则数据。"
      title="暂无规则"
    />

    <section
      v-for="rule in ruleForms"
      v-else
      :key="rule.ruleCode"
      class="admin-points-rule-card"
    >
      <h2 class="admin-points-rule-card__title">
        {{ rule.ruleName }}
      </h2>
      <p class="admin-points-rule-card__meta">
        {{ rule.ruleCode }}
      </p>

      <label>
        <span>积分值</span>
        <input v-model="rule.points" inputmode="numeric" type="number">
      </label>

      <label>
        <span>每日上限</span>
        <input v-model="rule.dailyLimit" inputmode="numeric" type="number">
      </label>

      <label>
        <span>状态</span>
        <select v-model="rule.status">
          <option value="enabled">启用</option>
          <option value="disabled">停用</option>
        </select>
      </label>

      <label>
        <span>生效开始</span>
        <input v-model="rule.effectiveFrom" type="text">
      </label>

      <label>
        <span>生效结束</span>
        <input v-model="rule.effectiveTo" type="text">
      </label>

      <p
        v-if="rule.errorMessage"
        class="admin-points-rule-card__error"
      >
        {{ rule.errorMessage }}
      </p>

      <button
        :disabled="rule.saving"
        type="button"
        @click="handleSave(rule.ruleCode)"
      >
        {{ rule.saving ? '保存中' : '保存规则' }}
      </button>
    </section>
  </MobilePage>
</template>
```

```js
const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

function createRuleForm(item) {
  return {
    dailyLimit: item.dailyLimit ?? '',
    effectiveFrom: item.effectiveFrom ?? '',
    effectiveTo: item.effectiveTo ?? '',
    errorMessage: '',
    points: item.points ?? 0,
    ruleCode: item.ruleCode,
    ruleName: item.ruleName,
    saving: false,
    status: item.status ?? 'enabled'
  };
}

async function loadRules() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getPointsRules();
    ruleForms.value = (response?.items ?? []).map(createRuleForm);
  } catch (error) {
    errorMessage.value = error.message;
    ruleForms.value = [];
  } finally {
    loading.value = false;
  }
}

async function handleSave(ruleCode) {
  const rule = ruleForms.value.find((item) => item.ruleCode === ruleCode);

  if (!rule) {
    return;
  }

  rule.errorMessage = '';
  rule.saving = true;

  try {
    const updated = await adminApi.updatePointsRule(ruleCode, {
      dailyLimit: rule.dailyLimit === '' ? null : Number(rule.dailyLimit),
      effectiveFrom: rule.effectiveFrom || null,
      effectiveTo: rule.effectiveTo || null,
      points: Number(rule.points),
      status: rule.status
    });

    Object.assign(rule, createRuleForm(updated));
  } catch (error) {
    rule.errorMessage = error.message;
  } finally {
    rule.saving = false;
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: PASS，规则页相关测试通过。

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/points/admin-points-rules-page.vue frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js
git commit -m "feat: add admin points rules page"
```

---

### Task 4: 实现积分流水查询页与格式化

**Files:**
- Modify: `frontend/src/modules/admin/points/admin-points-ledger-page.vue`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js`

- [ ] **Step 1: 写出积分流水页的失败测试**

在 `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js` 追加流水页测试：

```js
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

  const filters = wrapper.findAll('input');
  await filters[0].setValue('3');
  await filters[1].setValue('2026-04-01');
  await filters[2].setValue('2026-04-07');
  await wrapper.find('select').setValue('activity_feedback_reversal');
  await wrapper.find('button[type="button"]').trigger('click');
  await flushUi();

  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    '/api/admin/points/ledger?bizType=activity_feedback_reversal&dateFrom=2026-04-01&dateTo=2026-04-07&page=1&pageSize=10&userId=3',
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

  await wrapper.find('button[type="button"]').trigger('click');
  await flushUi();
  await flushUi();

  expect(wrapper.text()).toContain('积分流水加载失败');
  expect(wrapper.text()).not.toContain('李四');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: FAIL，提示流水页尚未真正加载、筛选和渲染。

- [ ] **Step 3: 写最小实现**

先在 `frontend/src/shared/utils/format.js` 增加业务类型与积分增减格式化：

```js
const pointsBizTypeLabels = {
  activity_feedback_grant: '活动反馈奖励',
  activity_feedback_reversal: '活动反馈冲减',
  activity_register: '活动报名',
  activity_signin: '活动签到',
  reward_redemption: '积分兑换'
};

export function formatPointsBizType(value) {
  return pointsBizTypeLabels[value] ?? value ?? '';
}

export function formatPointsDelta(value) {
  const numericValue = Number(value ?? 0);
  return numericValue > 0 ? `+${numericValue}` : String(numericValue);
}
```

再把 `frontend/src/modules/admin/points/admin-points-ledger-page.vue` 替换为真实页面：

```vue
<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="查看积分流水与当前账本变化。"
    title="积分流水"
  >
    <form
      class="admin-points-ledger-page__filters"
      @submit.prevent="loadLedger"
    >
      <input v-model="filters.userId" placeholder="用户 ID" type="text">
      <select v-model="filters.bizType">
        <option value="">全部类型</option>
        <option value="activity_register">活动报名</option>
        <option value="activity_signin">活动签到</option>
        <option value="activity_feedback_grant">活动反馈奖励</option>
        <option value="activity_feedback_reversal">活动反馈冲减</option>
        <option value="reward_redemption">积分兑换</option>
      </select>
      <input v-model="filters.dateFrom" type="date">
      <input v-model="filters.dateTo" type="date">
      <button type="submit">查询</button>
    </form>

    <p v-if="loading" class="admin-points-ledger-page__loading">加载中</p>
    <p v-else-if="errorMessage" class="admin-points-ledger-page__error">{{ errorMessage }}</p>
    <EmptyState
      v-else-if="!ledgerItems.length"
      description="当前没有积分流水数据。"
      title="暂无流水"
    />

    <article
      v-for="item in ledgerItems"
      v-else
      :key="item.ledgerId"
      class="admin-points-ledger-card"
    >
      <div class="admin-points-ledger-card__header">
        <h2 class="admin-points-ledger-card__title">
          {{ item.userName }} · {{ item.userId }}
        </h2>
        <p :class="['admin-points-ledger-card__delta', item.pointsDelta < 0 ? 'is-negative' : 'is-positive']">
          {{ formatPointsDelta(item.pointsDelta) }}
        </p>
      </div>
      <p class="admin-points-ledger-card__meta">
        {{ formatPointsBizType(item.bizType) }}
      </p>
      <p class="admin-points-ledger-card__meta">
        余额：{{ item.balanceAfter }}
      </p>
      <p class="admin-points-ledger-card__meta">
        备注：{{ item.remark || '无' }}
      </p>
      <p class="admin-points-ledger-card__meta">
        活动：{{ item.activityId || '无' }}
      </p>
      <p class="admin-points-ledger-card__meta">
        时间：{{ formatDateTime(item.createdAt) }}
      </p>
    </article>
  </MobilePage>
</template>
```

```js
const filters = ref({
  bizType: '',
  dateFrom: '',
  dateTo: '',
  userId: ''
});

async function loadLedger() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const query = {
      page: 1,
      pageSize: 10
    };

    if (filters.value.userId.trim()) {
      query.userId = filters.value.userId.trim();
    }

    if (filters.value.bizType) {
      query.bizType = filters.value.bizType;
    }

    if (filters.value.dateFrom) {
      query.dateFrom = filters.value.dateFrom;
    }

    if (filters.value.dateTo) {
      query.dateTo = filters.value.dateTo;
    }

    const response = await adminApi.getPointsLedger(query);
    ledgerItems.value = response?.items ?? [];
  } catch (error) {
    errorMessage.value = error.message;
    ledgerItems.value = [];
  } finally {
    loading.value = false;
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: PASS，规则页和流水页测试全部通过。

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/points/admin-points-ledger-page.vue frontend/src/shared/utils/format.js frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js
git commit -m "feat: add admin points ledger page"
```

---

### Task 5: 更新 README 并做最终验证

**Files:**
- Modify: `README.md`
- Modify: `frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js`
- Modify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`

- [ ] **Step 1: 补 README 中的当前页面与接口示例**

在 `README.md` 的当前前端页面清单补上：

```md
- 管理员端：`/admin/activities`、`/admin/activities/:activityId/feedbacks`、`/admin/feedbacks/:feedbackId`、`/admin/rewards`、`/admin/reward-redemptions`、`/admin/reward-redemptions/:id`、`/admin/points/rules`、`/admin/points/ledger`
```

保持已有管理员积分接口调用示例不变，只确保页面清单和当前实现一致。

- [ ] **Step 2: 运行目标测试**

Run: `npm --workspace frontend run test -- src/modules/admin/points/__tests__/admin-points-pages.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`

Expected: PASS，允许保留既有 jsdom navigation warning。

- [ ] **Step 3: 运行全量前端验证**

Run: `npm --workspace frontend run test`

Expected: PASS，所有前端测试通过。

Run: `npm --workspace frontend run lint`

Expected: PASS，退出码为 0。

- [ ] **Step 4: 提交**

```bash
git add README.md frontend/src/modules/admin/points/__tests__/admin-points-pages.test.js frontend/src/modules/member/profile/__tests__/me-page.test.js
git commit -m "docs: document admin points pages"
```

---

## 自检结果

### 1. Spec 覆盖

- 受控入口：Task 2 覆盖 `积分规则`、`积分流水` 入口和管理员路由守卫。
- 平台规则列表与单条保存：Task 3 覆盖加载、卡片内编辑、保存成功与失败保留输入。
- 积分流水查询：Task 4 覆盖默认加载、筛选查询、错误清空旧列表、正负积分展示。
- 不做活动级规则和人工调分：计划中没有新增对应页面、接口或任务。
- 文档同步：Task 5 更新 `README.md`。

### 2. Placeholder 扫描

- 未使用 `TODO`、`TBD`、`implement later` 等占位词。
- 每个任务都给了明确文件、代码片段、运行命令和预期结果。

### 3. 命名一致性

- API 命名统一为 `getPointsRules`、`updatePointsRule`、`getPointsLedger`。
- 页面文件统一为 `admin-points-rules-page.vue`、`admin-points-ledger-page.vue`。
- 格式化方法统一为 `formatPointsBizType`、`formatPointsDelta`。
