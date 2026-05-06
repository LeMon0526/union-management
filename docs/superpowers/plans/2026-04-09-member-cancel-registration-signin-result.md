# 会员取消报名与签到结果页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为会员补齐活动详情页取消报名能力和统一签到结果页，并让签到成功与失败都走同一结果承接路径。

**Architecture:** 延续当前会员端“活动详情页承接主操作”的结构。后端在 `backend/src/modules/activity` 增加 `DELETE /api/member/activities/:activityId/registrations`，前端在 `frontend/src/modules/member/activity` 扩展详情页按钮、最小签到输入区和新结果页，所有状态仍通过局部 `loading / error / data` 维护，不引入全局状态容器。签到结果通过路由 query 传递即时状态，再由结果页重新请求活动详情展示基础信息。

**Tech Stack:** Vue 3、现有自定义 Router、Vitest、@vue/test-utils、Express、better-sqlite3

---

## 实施说明

- 当前目录不是 Git 工作树，下面每个任务仍按逻辑分段给出 `git add` / `git commit` 命令；若环境仍不是 Git 仓库，则跳过提交步骤，只执行代码与测试变更。

## 文件结构

### 计划修改文件

- Modify: `backend/src/modules/activity/activity.routes.js`
- Modify: `backend/src/modules/activity/activity.handlers.js`
- Modify: `backend/src/modules/activity/activity.service.js`
- Modify: `backend/src/modules/activity/activity.repository.js`
- Modify: `backend/tests/member-activities.test.js`
- Modify: `frontend/src/api/member.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/activity/activity-detail-page.vue`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Modify: `README.md`

### 计划新增文件

- Create: `frontend/src/modules/member/activity/member-signin-result-page.vue`

---

### Task 1: 补齐会员取消报名后端接口

**Files:**
- Modify: `backend/src/modules/activity/activity.routes.js`
- Modify: `backend/src/modules/activity/activity.handlers.js`
- Modify: `backend/src/modules/activity/activity.service.js`
- Modify: `backend/src/modules/activity/activity.repository.js`
- Modify: `backend/tests/member-activities.test.js`

- [ ] **Step 1: 写出取消报名接口的失败测试**

在 `backend/tests/member-activities.test.js` 增加导入：

```js
import { createCancelMemberActivityRegistrationHandler } from '../src/modules/activity/activity.handlers.js';
```

增加成功取消测试：

```js
test('cancels a registered activity before signin and releases the occupied capacity', async () => {
  const handler = createCancelMemberActivityRegistrationHandler();
  const response = createMockResponse();
  const next = vi.fn();
  const request = createMemberRequest({
    params: {
      activityId: '1'
    },
    user: {
      id: 5
    },
    app: {
      locals: {
        db,
        env
      }
    }
  });

  await handler(request, response, next);

  const registration = db.prepare(
    `
      SELECT id, status
      FROM activity_registration
      WHERE activity_id = 1 AND user_id = 5
    `
  ).get();
  const activity = db.prepare(
    `
      SELECT registered_count
      FROM activity
      WHERE id = 1
    `
  ).get();

  expect(next).not.toHaveBeenCalled();
  expect(response.statusCode).toBe(200);
  expect(response.body).toMatchObject({
    activityId: 1,
    registrationId: registration.id,
    registrationStatus: 'cancelled'
  });
  expect(registration.status).toBe('cancelled');
  expect(activity.registered_count).toBe(3);
});
```

增加已签到不可取消测试：

```js
test('rejects cancellation when the member has already signed in', async () => {
  const handler = createCancelMemberActivityRegistrationHandler();
  const response = createMockResponse();
  const next = vi.fn();
  const request = createMemberRequest({
    params: {
      activityId: '1'
    },
    user: {
      id: 2
    },
    app: {
      locals: {
        db,
        env
      }
    }
  });

  await handler(request, response, next);

  expect(response.body).toBeNull();
  expect(next).toHaveBeenCalledTimes(1);
  expect(next.mock.calls[0][0]).toMatchObject({
    message: 'Signed-in registration cannot be cancelled',
    statusCode: 409
  });
});
```

增加无有效报名不可取消测试：

```js
test('rejects cancellation when no active registration exists', async () => {
  const handler = createCancelMemberActivityRegistrationHandler();
  const response = createMockResponse();
  const next = vi.fn();
  const request = createMemberRequest({
    params: {
      activityId: '3'
    },
    user: {
      id: 2
    },
    app: {
      locals: {
        db,
        env
      }
    }
  });

  await handler(request, response, next);

  expect(response.body).toBeNull();
  expect(next).toHaveBeenCalledTimes(1);
  expect(next.mock.calls[0][0]).toMatchObject({
    message: 'Active registration not found',
    statusCode: 404
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace backend run test -- member-activities.test.js`

Expected: FAIL，提示 `createCancelMemberActivityRegistrationHandler` 未定义。

- [ ] **Step 3: 写最小实现**

在 `backend/src/modules/activity/activity.repository.js` 增加取消报名所需查询与更新：

```js
export function findActiveActivityRegistration(db, { activityId, userId }) {
  return db
    .prepare(
      `
        SELECT id, status
        FROM activity_registration
        WHERE activity_id = ?
          AND user_id = ?
          AND status IN ('registered', 'signed_in')
      `
    )
    .get(activityId, userId);
}

export function decrementActivityRegisteredCount(db, activityId) {
  db.prepare(
    `
      UPDATE activity
      SET
        registered_count = CASE
          WHEN registered_count > 0 THEN registered_count - 1
          ELSE 0
        END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(activityId);
}

export function cancelActivityRegistration(db, { registrationId }) {
  db.prepare(
    `
      UPDATE activity_registration
      SET
        status = 'cancelled',
        cancelled_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
  ).run(registrationId);
}
```

在 `backend/src/modules/activity/activity.service.js` 引入并实现服务：

```js
import {
  cancelActivityRegistration,
  createActivityFeedback,
  createActivityFeedbackMedia,
  createActivityRegistration,
  createPointsGrantRecord,
  createPointsLedgerEntry,
  createSigninRecord,
  decrementActivityRegisteredCount,
  ensureMemberPointsAccount,
  findActiveActivityRegistration,
  findActivityById,
  findActivityFeedbackMedia,
  findActivityRegistration,
  findFeedbackPointsRule,
  findFeedbackPointsSummary,
  findLatestActivityFeedback,
  findMemberActivities,
  findMemberActivityDetail,
  findMyActivities,
  findRegisterPointsRule,
  findSigninPointsRule,
  findSigninQr,
  findSigninRecord,
  incrementActivityRegisteredCount,
  updateMemberPointsAccount,
  updateRegistrationStatus
} from './activity.repository.js';
```

```js
export function cancelMemberActivityRegistration(db, userId, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);
  const activity = findActivityById(db, numericActivityId);

  if (!activity) {
    const error = new Error('Activity not found');
    error.statusCode = 404;
    throw error;
  }

  const registration = findActiveActivityRegistration(db, {
    activityId: numericActivityId,
    userId
  });

  if (!registration || registration.status === 'cancelled') {
    const error = new Error('Active registration not found');
    error.statusCode = 404;
    throw error;
  }

  if (registration.status === 'signed_in') {
    const error = new Error('Signed-in registration cannot be cancelled');
    error.statusCode = 409;
    throw error;
  }

  const transaction = db.transaction(() => {
    cancelActivityRegistration(db, {
      registrationId: registration.id
    });
    decrementActivityRegisteredCount(db, numericActivityId);

    return {
      activityId: numericActivityId,
      registrationId: registration.id,
      registrationStatus: 'cancelled'
    };
  });

  return transaction();
}
```

在 `backend/src/modules/activity/activity.handlers.js` 增加 handler：

```js
import {
  cancelMemberActivityRegistration,
  getMemberActivityFeedback,
  getMemberActivityDetail,
  listMemberActivities,
  listMyActivities,
  registerMemberActivity,
  resubmitMemberActivityFeedback,
  signinMemberActivity,
  submitMemberActivityFeedback
} from './activity.service.js';
```

```js
export function createCancelMemberActivityRegistrationHandler() {
  return (req, res, next) => {
    try {
      const payload = cancelMemberActivityRegistration(
        req.app.locals.db,
        req.user.id,
        req.params.activityId
      );
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
```

在 `backend/src/modules/activity/activity.routes.js` 注册路由：

```js
router.delete('/activities/:activityId/registrations', createCancelMemberActivityRegistrationHandler());
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace backend run test -- member-activities.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add backend/src/modules/activity/activity.routes.js backend/src/modules/activity/activity.handlers.js backend/src/modules/activity/activity.service.js backend/src/modules/activity/activity.repository.js backend/tests/member-activities.test.js
git commit -m "feat: add member registration cancellation"
```

---

### Task 2: 扩展会员 API 与签到结果路由

**Files:**
- Modify: `frontend/src/api/member.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Create: `frontend/src/modules/member/activity/member-signin-result-page.vue`

- [ ] **Step 1: 写出会员 API 与结果页路由的失败测试**

在 `frontend/src/modules/member/activity/__tests__/activity-pages.test.js` 增加 API 测试：

```js
test('cancels member registration through the delete registration endpoint', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({ registrationStatus: 'cancelled' }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '2'
  });

  await api.cancelActivityRegistration(3);

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/activities/3/registrations',
    expect.objectContaining({
      method: 'DELETE'
    })
  );
});
```

增加结果页路由渲染测试：

```js
test('renders the member signin result page through the dedicated route', async () => {
  mockFetchSequence({
    activityId: 2,
    title: '安全生产培训',
    summary: '提升安全意识。',
    location: '培训教室',
    startAt: '2026-03-15 14:00:00',
    endAt: '2026-03-15 16:00:00',
    signupStatus: 'closed',
    capacity: 40,
    registeredCount: 30,
    registrationStatus: 'signed_in',
    signinStatus: 'signed_in',
    feedbackStatus: 'not_submitted',
    feedbackReviewStatus: null,
    canRegister: false,
    canCancelRegistration: false,
    canSignin: false,
    canSubmitFeedback: true,
    canResubmitFeedback: false
  });

  const { wrapper } = await renderRoute('/activities/2/signin-result?status=success&message=%E7%AD%BE%E5%88%B0%E6%88%90%E5%8A%9F&pointsGranted=10');

  expect(wrapper.text()).toContain('签到成功');
  expect(wrapper.text()).toContain('安全生产培训');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: FAIL，提示 `cancelActivityRegistration` 未定义，或新路由未注册。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/api/member.js` 增加：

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
    cancelActivityRegistration: (activityId) =>
      request(`/api/member/activities/${activityId}/registrations`, { method: 'DELETE' }),
    signinActivity: (activityId, body) =>
      request(`/api/member/activities/${activityId}/signins`, {
        body,
        method: 'POST'
      }),
    submitActivityFeedback: (activityId, body) =>
      request(`/api/member/activities/${activityId}/feedback`, {
        body,
        method: 'POST'
      }),
    // ...existing methods
  };
}
```

在 `frontend/src/router/index.js` 增加导入和路由：

```js
import MemberSigninResultPage from '../modules/member/activity/member-signin-result-page.vue';
```

```js
{
  component: MemberSigninResultPage,
  path: '/activities/:activityId/signin-result'
},
```

创建最小结果页 `frontend/src/modules/member/activity/member-signin-result-page.vue`：

```vue
<template>
  <MobilePage
    eyebrow="Signin Result"
    :title="statusTitle"
    :subtitle="message"
  >
    <p v-if="loading">加载中</p>
    <p v-else-if="errorMessage">{{ errorMessage }}</p>
    <section v-else-if="detail">
      <h2>{{ detail.title }}</h2>
      <p>{{ detail.location }}</p>
      <p>{{ formatDateTime(detail.startAt) }}</p>
    </section>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {}, query: {} })
  }
});

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const detail = ref(null);
const loading = ref(true);
const errorMessage = ref('');
const statusTitle = computed(() =>
  props.route?.query?.status === 'success' ? '签到成功' : '签到失败'
);
const message = computed(() => props.route?.query?.message ?? '请返回活动详情重试。');

async function loadDetail() {
  try {
    detail.value = await memberApi.getActivityDetail(props.route.params.activityId);
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);
</script>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/api/member.js frontend/src/router/index.js frontend/src/modules/member/activity/member-signin-result-page.vue frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "feat: add member signin result route"
```

---

### Task 3: 扩展活动详情页取消报名与签到交互

**Files:**
- Modify: `frontend/src/modules/member/activity/activity-detail-page.vue`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: 写出活动详情页交互的失败测试**

在 `frontend/src/modules/member/activity/__tests__/activity-pages.test.js` 追加取消报名成功测试：

```js
test('cancels registration from the activity detail page and refreshes detail in place', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 1,
        title: '春季健步行',
        summary: '春季户外健步活动。',
        location: '滨江公园',
        startAt: '2026-03-10 09:00:00',
        endAt: '2026-03-10 12:00:00',
        signupStatus: 'closed',
        capacity: 100,
        registeredCount: 4,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: true,
        canSignin: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 1,
        registrationId: 4,
        registrationStatus: 'cancelled'
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 1,
        title: '春季健步行',
        summary: '春季户外健步活动。',
        location: '滨江公园',
        startAt: '2026-03-10 09:00:00',
        endAt: '2026-03-10 12:00:00',
        signupStatus: 'closed',
        capacity: 100,
        registeredCount: 3,
        registrationStatus: null,
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: false,
        canSignin: false,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    );

  const { wrapper } = await renderRoute('/activities/1');

  await findButtonByText(wrapper, '取消报名').trigger('click');
  await flushUi();
  await flushUi();

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/member/activities/1/registrations',
    expect.objectContaining({
      method: 'DELETE'
    })
  );
  expect(wrapper.text()).not.toContain('取消报名');
});
```

增加签到空码校验测试：

```js
test('blocks signin submit when qrCode is empty', async () => {
  mockFetchSequence({
    activityId: 2,
    title: '安全生产培训',
    summary: '提升安全意识。',
    location: '培训教室',
    startAt: '2026-03-15 14:00:00',
    endAt: '2026-03-15 16:00:00',
    signupStatus: 'closed',
    capacity: 40,
    registeredCount: 30,
    registrationStatus: 'registered',
    signinStatus: 'not_signed_in',
    feedbackStatus: 'not_submitted',
    feedbackReviewStatus: null,
    canRegister: false,
    canCancelRegistration: true,
    canSignin: true,
    canSubmitFeedback: false,
    canResubmitFeedback: false
  });

  const { wrapper } = await renderRoute('/activities/2');

  await findButtonByText(wrapper, '去签到').trigger('click');
  await flushUi();
  await findButtonByText(wrapper, '提交签到').trigger('click');
  await flushUi();

  expect(wrapper.text()).toContain('签到码不能为空');
});
```

增加签到成功跳转测试：

```js
test('navigates to signin result page after successful signin submission', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 2,
        title: '安全生产培训',
        summary: '提升安全意识。',
        location: '培训教室',
        startAt: '2026-03-15 14:00:00',
        endAt: '2026-03-15 16:00:00',
        signupStatus: 'closed',
        capacity: 40,
        registeredCount: 30,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: true,
        canSignin: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 2,
        signinRecordId: 4,
        signinMethod: 'qr',
        registrationStatus: 'signed_in',
        pointsGranted: 10
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 2,
        title: '安全生产培训',
        summary: '提升安全意识。',
        location: '培训教室',
        startAt: '2026-03-15 14:00:00',
        endAt: '2026-03-15 16:00:00',
        signupStatus: 'closed',
        capacity: 40,
        registeredCount: 30,
        registrationStatus: 'signed_in',
        signinStatus: 'signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: false,
        canSignin: false,
        canSubmitFeedback: true,
        canResubmitFeedback: false
      })
    );

  const { wrapper, router } = await renderRoute('/activities/2');

  await findButtonByText(wrapper, '去签到').trigger('click');
  await wrapper.find('input[name="qrCode"]').setValue('SAFETY_TRAINING_SIGNIN');
  await findButtonByText(wrapper, '提交签到').trigger('click');
  await flushUi();
  await flushUi();

  expect(router.currentRoute.value.fullPath).toContain('/activities/2/signin-result');
  expect(router.currentRoute.value.fullPath).toContain('status=success');
});
```

增加签到失败跳转测试：

```js
test('navigates to signin result page after failed signin submission', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 2,
        title: '安全生产培训',
        summary: '提升安全意识。',
        location: '培训教室',
        startAt: '2026-03-15 14:00:00',
        endAt: '2026-03-15 16:00:00',
        signupStatus: 'closed',
        capacity: 40,
        registeredCount: 30,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: true,
        canSignin: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    )
    .mockRejectedValueOnce(new Error('签到码无效'))
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 2,
        title: '安全生产培训',
        summary: '提升安全意识。',
        location: '培训教室',
        startAt: '2026-03-15 14:00:00',
        endAt: '2026-03-15 16:00:00',
        signupStatus: 'closed',
        capacity: 40,
        registeredCount: 30,
        registrationStatus: 'registered',
        signinStatus: 'not_signed_in',
        feedbackStatus: 'not_submitted',
        feedbackReviewStatus: null,
        canRegister: false,
        canCancelRegistration: true,
        canSignin: true,
        canSubmitFeedback: false,
        canResubmitFeedback: false
      })
    );

  const { wrapper, router } = await renderRoute('/activities/2');

  await findButtonByText(wrapper, '去签到').trigger('click');
  await wrapper.find('input[name="qrCode"]').setValue('INVALID_SIGNIN_CODE');
  await findButtonByText(wrapper, '提交签到').trigger('click');
  await flushUi();
  await flushUi();

  expect(router.currentRoute.value.fullPath).toContain('/activities/2/signin-result');
  expect(router.currentRoute.value.fullPath).toContain('status=error');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: FAIL，提示详情页缺少 `取消报名`、`去签到`、`提交签到` 或新交互逻辑。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/modules/member/activity/activity-detail-page.vue` 增加局部状态：

```js
import { computed, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { RouterLink, useRouter } from '../../../router/index.js';
```

```js
const router = useRouter();
const qrCode = ref('');
const showSigninForm = ref(false);
const isCancelling = ref(false);
const isSigningIn = ref(false);
```

增加取消报名逻辑：

```js
async function handleCancelRegistration() {
  const targetActivityId = activityId.value;

  if (!targetActivityId || isCancelling.value) {
    return;
  }

  isCancelling.value = true;
  errorMessage.value = '';

  try {
    await memberApi.cancelActivityRegistration(targetActivityId);
    await loadDetail(targetActivityId);
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isCancelling.value = false;
  }
}
```

增加签到跳转逻辑：

```js
function buildSigninResultPath(status, message, pointsGranted) {
  const query = new URLSearchParams();
  query.set('status', status);

  if (message) {
    query.set('message', message);
  }

  if (pointsGranted !== undefined && pointsGranted !== null) {
    query.set('pointsGranted', String(pointsGranted));
  }

  return `/activities/${activityId.value}/signin-result?${query.toString()}`;
}

async function handleSigninSubmit() {
  if (!activityId.value || isSigningIn.value) {
    return;
  }

  if (!qrCode.value.trim()) {
    errorMessage.value = '签到码不能为空';
    return;
  }

  isSigningIn.value = true;
  errorMessage.value = '';

  try {
    const response = await memberApi.signinActivity(activityId.value, {
      qrCode: qrCode.value.trim()
    });

    await router.push(
      buildSigninResultPath('success', '签到成功', response?.pointsGranted)
    );
  } catch (error) {
    await router.push(
      buildSigninResultPath('error', error.message || '签到失败')
    );
  } finally {
    isSigningIn.value = false;
  }
}
```

在模板中为 `registered + canSignin` 状态增加按钮与输入区：

```vue
<button
  v-if="detail.canSignin"
  class="activity-detail__primary"
  type="button"
  @click="showSigninForm = !showSigninForm"
>
  去签到
</button>

<button
  v-if="detail.canCancelRegistration"
  class="activity-detail__secondary-button"
  :disabled="isCancelling"
  type="button"
  @click="handleCancelRegistration"
>
  {{ isCancelling ? '取消中...' : '取消报名' }}
</button>

<div
  v-if="showSigninForm && detail.canSignin"
  class="activity-detail__signin-form"
>
  <input
    v-model="qrCode"
    name="qrCode"
    type="text"
  >
  <button
    class="activity-detail__primary"
    :disabled="isSigningIn"
    type="button"
    @click="handleSigninSubmit"
  >
    {{ isSigningIn ? '提交中...' : '提交签到' }}
  </button>
</div>
```

路由切换时重置输入区：

```js
watch(activityId, () => {
  qrCode.value = '';
  showSigninForm.value = false;
  isCancelling.value = false;
  isSigningIn.value = false;
});
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/member/activity/activity-detail-page.vue frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "feat: add member cancel and signin actions"
```

---

### Task 4: 完善签到结果页与 README 文档回填

**Files:**
- Create: `frontend/src/modules/member/activity/member-signin-result-page.vue`
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Modify: `README.md`

- [ ] **Step 1: 写出签到结果页细节的失败测试**

在 `frontend/src/modules/member/activity/__tests__/activity-pages.test.js` 增加成功态和失败态文案测试：

```js
test('renders signin result success state with points and navigation links', async () => {
  mockFetchSequence({
    activityId: 2,
    title: '安全生产培训',
    summary: '提升安全意识。',
    location: '培训教室',
    startAt: '2026-03-15 14:00:00',
    endAt: '2026-03-15 16:00:00',
    signupStatus: 'closed',
    capacity: 40,
    registeredCount: 30,
    registrationStatus: 'signed_in',
    signinStatus: 'signed_in',
    feedbackStatus: 'not_submitted',
    feedbackReviewStatus: null,
    canRegister: false,
    canCancelRegistration: false,
    canSignin: false,
    canSubmitFeedback: true,
    canResubmitFeedback: false
  });

  const { wrapper } = await renderRoute('/activities/2/signin-result?status=success&message=%E7%AD%BE%E5%88%B0%E6%88%90%E5%8A%9F&pointsGranted=10');

  expect(wrapper.text()).toContain('签到成功');
  expect(wrapper.text()).toContain('获得积分 10');
  expect(wrapper.find('a[href="/activities/2"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/my-activities"]').exists()).toBe(true);
});

test('renders signin result error state and fallback message when detail load fails', async () => {
  globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Activity not found'));

  const { wrapper } = await renderRoute('/activities/2/signin-result?status=error&message=%E7%AD%BE%E5%88%B0%E7%A0%81%E6%97%A0%E6%95%88');

  expect(wrapper.text()).toContain('签到失败');
  expect(wrapper.text()).toContain('签到码无效');
  expect(wrapper.text()).toContain('Activity not found');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: FAIL，提示结果页缺少文案或导航链接。

- [ ] **Step 3: 写最小实现**

完善 `frontend/src/modules/member/activity/member-signin-result-page.vue`：

```vue
<template>
  <MobilePage
    eyebrow="Signin Result"
    :title="statusTitle"
    :subtitle="message"
  >
    <p
      v-if="detailError"
      class="member-signin-result-page__error"
    >
      {{ detailError }}
    </p>

    <section
      v-if="detail"
      class="member-signin-result-page__panel"
    >
      <h2 class="member-signin-result-page__activity-title">
        {{ detail.title }}
      </h2>
      <p class="member-signin-result-page__meta">
        {{ detail.location }}
      </p>
      <p class="member-signin-result-page__meta">
        {{ formatDateTime(detail.startAt) }}
      </p>
      <p
        v-if="isSuccess && pointsGranted"
        class="member-signin-result-page__points"
      >
        获得积分 {{ pointsGranted }}
      </p>
    </section>

    <div class="member-signin-result-page__actions">
      <RouterLink
        class="member-signin-result-page__link"
        :to="`/activities/${activityId}`"
      >
        返回活动详情
      </RouterLink>
      <RouterLink
        v-if="isSuccess"
        class="member-signin-result-page__link"
        to="/my-activities"
      >
        返回我的活动
      </RouterLink>
    </div>
  </MobilePage>
</template>
```

```js
const activityId = computed(() => props.route?.params?.activityId);
const isSuccess = computed(() => props.route?.query?.status === 'success');
const pointsGranted = computed(() => props.route?.query?.pointsGranted ?? '');
const detailError = ref('');
```

详情加载失败时保留结果态：

```js
async function loadDetail() {
  try {
    detail.value = await memberApi.getActivityDetail(activityId.value);
  } catch (error) {
    detailError.value = error.message;
  } finally {
    loading.value = false;
  }
}
```

在 `README.md` 的“当前前端已实现页面”会员端列表中追加：

```md
- 会员端：`/activities`、`/my-activities`、`/activities/:activityId`、`/activities/:activityId/signin-result`、`/activities/:activityId/feedback/write`、`/activities/:activityId/feedback`、`/points`、`/rewards`、`/rewards/:rewardId`、`/rewards/:rewardId/redeem`、`/reward-redemptions`、`/reward-redemptions/:id`、`/me`
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

- [ ] **Step 5: 跑本轮回归**

Run: `npm --workspace backend run test -- member-activities.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

Expected: PASS

Run: `npm run test`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add frontend/src/modules/member/activity/member-signin-result-page.vue frontend/src/modules/member/activity/__tests__/activity-pages.test.js README.md
git commit -m "feat: add member signin result page"
```

---

## 自检

- Spec coverage: 已覆盖取消报名后端接口、会员 API 扩展、活动详情页取消报名与签到交互、统一签到结果页、README 页面清单回填。
- Placeholder scan: 未使用 `TODO`、`TBD`、`implement later`、`similar to` 等占位词。
- Type consistency: 前后端统一使用 `cancelActivityRegistration`、`signinActivity`、`registrationStatus`、`pointsGranted`、`status=success|error` 等命名；签到结果页路由固定为 `/activities/:activityId/signin-result`。
