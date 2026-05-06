# Frontend H5 Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single Vue 3 + Vite + Element Plus H5 frontend that can locally switch `x-user-id`, render the first batch of member/admin pages, and connect to the already-implemented backend APIs.

**Architecture:** Add a new `frontend/` Vite app with a shared app shell, route-based member/admin areas, a lightweight identity store persisted in local storage, and a small API layer that injects `x-user-id` into every request. Implement only the first six pages confirmed in the spec and keep all not-yet-built flows out of scope except for explicit disabled placeholders.

**Tech Stack:** Vue 3, Vite, Vue Router, Element Plus, native `fetch`, Vitest, Testing Library

---

## File Map

### Create

- `frontend/package.json`
- `frontend/vite.config.js`
- `frontend/index.html`
- `frontend/src/main.js`
- `frontend/src/App.vue`
- `frontend/src/styles.css`
- `frontend/src/router/index.js`
- `frontend/src/app/app-shell.vue`
- `frontend/src/app/app-shell.css`
- `frontend/src/api/http.js`
- `frontend/src/api/member.js`
- `frontend/src/api/admin.js`
- `frontend/src/shared/stores/session.js`
- `frontend/src/shared/utils/format.js`
- `frontend/src/shared/components/mobile-page.vue`
- `frontend/src/shared/components/status-badge.vue`
- `frontend/src/shared/components/empty-state.vue`
- `frontend/src/modules/member/activity/activity-list-page.vue`
- `frontend/src/modules/member/activity/my-activities-page.vue`
- `frontend/src/modules/member/activity/activity-detail-page.vue`
- `frontend/src/modules/member/points/points-center-page.vue`
- `frontend/src/modules/member/profile/me-page.vue`
- `frontend/src/modules/admin/activity/admin-activities-page.vue`
- `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- `frontend/src/test/test-utils.js`
- `frontend/src/test/mock-fetch.js`

### Modify

- `package.json`
- `README.md`
- `docs/product/2026-03-31-frontend-page-flow.md`

## Task 1: Scaffold the Frontend Workspace

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.js`
- Create: `frontend/src/App.vue`
- Create: `frontend/src/styles.css`
- Modify: `package.json`
- Modify: `README.md`

- [ ] **Step 1: Write the failing smoke test for frontend bootstrap**

```js
import { describe, expect, test } from 'vitest';

describe('frontend package scaffold', () => {
  test('declares a frontend workspace package', async () => {
    const pkg = await import('../../package.json', { with: { type: 'json' } });
    expect(pkg.default.workspaces).toContain('frontend');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/frontend-workspace-smoke.test.js`  
Expected: FAIL because `frontend` workspace is not declared and the smoke test file does not exist yet.

- [ ] **Step 3: Write the minimal workspace and app scaffold**

```json
{
  "name": "frontend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  }
}
```

```js
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()]
});
```

```js
import { createApp } from 'vue';
import App from './App.vue';
import './styles.css';

createApp(App).mount('#app');
```

- [ ] **Step 4: Add root scripts and initialization instructions**

```json
{
  "scripts": {
    "dev": "npm run dev:frontend",
    "dev:frontend": "npm --workspace frontend run dev",
    "dev:backend": "npm --workspace backend run dev",
    "build": "npm --workspace frontend run build",
    "test": "npm --workspace backend run test && npm --workspace frontend run test"
  }
}
```

```md
### 启动前端

```bash
npm run dev:frontend
```
```

- [ ] **Step 5: Run the new frontend smoke test**

Run: `npm --workspace frontend run test`  
Expected: PASS with the new scaffold smoke test green.

## Task 2: Add Router, Session Store, and Shared App Shell

**Files:**
- Create: `frontend/src/router/index.js`
- Create: `frontend/src/app/app-shell.vue`
- Create: `frontend/src/app/app-shell.css`
- Create: `frontend/src/shared/stores/session.js`
- Create: `frontend/src/shared/components/mobile-page.vue`
- Create: `frontend/src/shared/components/status-badge.vue`
- Create: `frontend/src/shared/components/empty-state.vue`
- Modify: `frontend/src/main.js`
- Test: `frontend/src/modules/member/profile/__tests__/me-page.test.js`

- [ ] **Step 1: Write the failing session and route guard test**

```js
test('redirects non-admin users away from /admin/activities', async () => {
  const { router, session } = createTestApp({ initialRoute: '/admin/activities' });
  session.setUserId('2');
  await router.isReady();
  expect(router.currentRoute.value.fullPath).toBe('/me');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`  
Expected: FAIL because router and session store are not implemented.

- [ ] **Step 3: Implement the shared session store and route guard**

```js
const demoUsers = {
  '1': { userId: '1', name: '系统管理员', isAdmin: true },
  '2': { userId: '2', name: '张三', isAdmin: false },
  '3': { userId: '3', name: '李四', isAdmin: false },
  '4': { userId: '4', name: '王五', isAdmin: false },
  '5': { userId: '5', name: '赵六', isAdmin: false }
};

export function createSessionStore() {
  // load and persist selected user id
}
```

```js
router.beforeEach((to) => {
  if (to.meta.requiresAdmin && !session.currentUser.value?.isAdmin) {
    return '/me';
  }

  return true;
});
```

- [ ] **Step 4: Implement the app shell with bottom navigation**

```vue
<template>
  <div class="app-shell">
    <main class="app-shell__body">
      <RouterView />
    </main>
    <nav class="app-shell__nav">
      <RouterLink to="/activities">活动</RouterLink>
      <RouterLink to="/my-activities">我的活动</RouterLink>
      <RouterLink to="/points">积分中心</RouterLink>
      <RouterLink to="/me">我的</RouterLink>
    </nav>
  </div>
</template>
```

- [ ] **Step 5: Re-run the route guard test**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`  
Expected: PASS.

## Task 3: Add HTTP Client and API Modules

**Files:**
- Create: `frontend/src/api/http.js`
- Create: `frontend/src/api/member.js`
- Create: `frontend/src/api/admin.js`
- Create: `frontend/src/test/mock-fetch.js`
- Create: `frontend/src/test/test-utils.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing API header injection test**

```js
test('adds x-user-id header to member activity requests', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ items: [] }));
  const api = createMemberApi({ baseUrl: 'http://localhost:3000', fetchImpl: fetchSpy, userId: '3' });

  await api.getActivities();

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/activities',
    expect.objectContaining({
      headers: expect.objectContaining({
        'x-user-id': '3'
      })
    })
  );
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`  
Expected: FAIL because API modules do not exist.

- [ ] **Step 3: Implement the HTTP client and endpoint wrappers**

```js
export function createHttpClient({ baseUrl, getUserId, fetchImpl = fetch }) {
  return async function request(path, options = {}) {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': getUserId(),
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return response.json();
  };
}
```

- [ ] **Step 4: Add member/admin API functions used in this phase**

```js
export function createMemberApi(http) {
  return {
    getActivities: (query = '') => http(`/api/member/activities${query}`),
    getMyActivities: (query = '') => http(`/api/member/my-activities${query}`),
    getActivityDetail: (activityId) => http(`/api/member/activities/${activityId}`),
    registerActivity: (activityId) =>
      http(`/api/member/activities/${activityId}/registrations`, { method: 'POST' }),
    getPointsAccount: () => http('/api/member/points/account'),
    getPointsLedger: (query = '') => http(`/api/member/points/ledger${query}`)
  };
}
```

- [ ] **Step 5: Re-run the API test**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`  
Expected: PASS.

## Task 4: Implement the Member Activity Pages

**Files:**
- Create: `frontend/src/modules/member/activity/activity-list-page.vue`
- Create: `frontend/src/modules/member/activity/my-activities-page.vue`
- Create: `frontend/src/modules/member/activity/activity-detail-page.vue`
- Create: `frontend/src/shared/utils/format.js`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing activity page rendering test**

```js
test('renders activity cards from the activities endpoint', async () => {
  mockFetchOnce({
    items: [
      {
        activityId: 3,
        title: '职工读书分享会',
        location: '职工书屋',
        startAt: '2026-04-08 19:00:00',
        signupStatus: 'open',
        capacity: 50,
        registeredCount: 1
      }
    ],
    page: 1,
    pageSize: 10,
    total: 1
  });

  renderRoute('/activities');

  expect(await screen.findByText('职工读书分享会')).toBeInTheDocument();
  expect(screen.getByText('职工书屋')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`  
Expected: FAIL because the pages and routes are missing.

- [ ] **Step 3: Implement `活动列表页` and `我的活动页`**

```vue
<script setup>
const filters = ['signup_open', 'upcoming', 'finished'];
onMounted(loadActivities);
</script>

<template>
  <mobile-page title="活动">
    <div class="filter-tabs">...</div>
    <div class="activity-card" v-for="item in items" :key="item.activityId">...</div>
  </mobile-page>
</template>
```

- [ ] **Step 4: Implement `活动详情页` with register action**

```vue
<el-button
  v-if="detail.canRegister"
  type="primary"
  @click="handleRegister"
>
  立即报名
</el-button>
```

```js
async function handleRegister() {
  await memberApi.registerActivity(route.params.activityId);
  await loadDetail();
}
```

- [ ] **Step 5: Re-run the activity page tests**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`  
Expected: PASS.

## Task 5: Implement the Points Center Page

**Files:**
- Create: `frontend/src/modules/member/points/points-center-page.vue`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- Modify: `frontend/src/router/index.js`

- [ ] **Step 1: Write the failing points center test**

```js
test('renders points account summary and ledger rows', async () => {
  mockFetchSequence(
    { availablePoints: 35, frozenPoints: 0, earnedPoints: 50, spentPoints: 0, reversedPoints: 15 },
    { items: [{ id: 1, bizType: 'activity_feedback_reversal', pointsDelta: -15, remark: '反馈驳回冲减' }], page: 1, pageSize: 10, total: 1 }
  );

  renderRoute('/points');

  expect(await screen.findByText('35')).toBeInTheDocument();
  expect(screen.getByText('反馈驳回冲减')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`  
Expected: FAIL because the page is not implemented.

- [ ] **Step 3: Implement the page using account + ledger endpoints**

```vue
<template>
  <mobile-page title="积分中心">
    <section class="points-hero">...</section>
    <section class="points-stats">...</section>
    <section class="points-ledger">...</section>
  </mobile-page>
</template>
```

- [ ] **Step 4: Add biz type filter tabs for the ledger**

```js
const ledgerFilters = ['', 'activity_register', 'activity_signin', 'activity_feedback_grant', 'activity_feedback_reversal'];
```

- [ ] **Step 5: Re-run the points center test**

Run: `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`  
Expected: PASS.

## Task 6: Implement the Me Page and Admin Entry

**Files:**
- Create: `frontend/src/modules/member/profile/me-page.vue`
- Test: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Modify: `frontend/src/router/index.js`

- [ ] **Step 1: Write the failing identity switch test**

```js
test('shows admin entry only for admin user', async () => {
  const { session } = renderRoute('/me');
  session.setUserId('1');

  expect(await screen.findByText('活动管理中心')).toBeInTheDocument();

  session.setUserId('2');

  expect(screen.queryByText('活动管理中心')).toBeNull();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`  
Expected: FAIL because the page does not exist yet.

- [ ] **Step 3: Implement the page with local identity switching**

```vue
<el-select v-model="selectedUserId" @change="handleSwitch">
  <el-option v-for="user in demoUsers" :key="user.userId" :label="user.name" :value="user.userId" />
</el-select>
```

```js
function handleSwitch(userId) {
  session.setUserId(userId);
}
```

- [ ] **Step 4: Add the admin entry card**

```vue
<RouterLink v-if="currentUser?.isAdmin" to="/admin/activities">
  活动管理中心
</RouterLink>
```

- [ ] **Step 5: Re-run the me page tests**

Run: `npm --workspace frontend run test -- src/modules/member/profile/__tests__/me-page.test.js`  
Expected: PASS.

## Task 7: Implement the Admin Activity List Page

**Files:**
- Create: `frontend/src/modules/admin/activity/admin-activities-page.vue`
- Test: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `frontend/src/router/index.js`

- [ ] **Step 1: Write the failing admin activities page test**

```js
test('loads admin activities for admin user', async () => {
  mockFetchOnce({
    items: [
      {
        activityId: 1,
        title: '春季健步走活动',
        location: '滨江步道',
        status: 'finished',
        signupStatus: 'closed',
        capacity: 100,
        registeredCount: 36
      }
    ],
    page: 1,
    pageSize: 10,
    total: 1
  });

  renderRoute('/admin/activities', { userId: '1' });

  expect(await screen.findByText('春季健步走活动')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`  
Expected: FAIL because the page does not exist.

- [ ] **Step 3: Implement the admin activity list page**

```vue
<template>
  <mobile-page title="活动管理">
    <div class="admin-filter-row">...</div>
    <div class="admin-activity-card" v-for="item in items" :key="item.activityId">...</div>
  </mobile-page>
</template>
```

- [ ] **Step 4: Add route-level admin protection**

```js
{
  path: '/admin/activities',
  component: AdminActivitiesPage,
  meta: { requiresAdmin: true }
}
```

- [ ] **Step 5: Re-run the admin page tests**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`  
Expected: PASS.

## Task 8: Final Integration, Docs, and Verification

**Files:**
- Modify: `README.md`
- Modify: `docs/product/2026-03-31-frontend-page-flow.md`
- Verify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Verify: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- Verify: `frontend/src/modules/member/profile/__tests__/me-page.test.js`
- Verify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: Update local frontend run instructions**

```md
npm run dev:frontend
npm run build
```

- [ ] **Step 2: Update the frontend page flow doc to mark implemented pages**

```md
- 已实现：活动列表页、我的活动页、活动详情页、积分中心页、我的页、活动管理列表页
```

- [ ] **Step 3: Run the frontend test suite**

Run: `npm --workspace frontend run test`  
Expected: PASS.

- [ ] **Step 4: Run the combined workspace test suite**

Run: `npm test`  
Expected: PASS for both backend and frontend.

- [ ] **Step 5: Run the production frontend build**

Run: `npm --workspace frontend run build`  
Expected: PASS with a generated Vite production bundle.

## Self-Review

### Spec coverage

- 单一前端项目：Task 1, Task 2
- 会员端首批 5 页：Task 4, Task 5, Task 6
- 管理员活动列表页：Task 7
- `x-user-id` 本地身份切换：Task 2, Task 6
- 首批接口接入：Task 3, Task 4, Task 5, Task 7
- 移动端 H5 壳层：Task 2

### Placeholder scan

- 计划未保留 `TODO`、`TBD`、`similar to` 之类占位语句
- 未把未实现页面混入本轮交付范围

### Type consistency

- 路由路径和 spec 保持一致
- API 名称使用 member/admin 两组明确命名
- 身份切换统一以字符串 `userId` 存储，避免前端本地状态类型漂移
