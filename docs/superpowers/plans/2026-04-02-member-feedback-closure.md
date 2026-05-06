# Member Feedback Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the member feedback submission/detail flow in the existing Vue H5 frontend so users can submit feedback, view review status, and resubmit after rejection.

**Architecture:** Extend the current member activity module with two new routes and two new page components. Keep all business-state decisions driven by existing backend APIs, add only minimal demo-media mapping in the frontend, and update current activity pages to navigate into the new flow without changing unrelated behavior.

**Tech Stack:** Vue 3, custom router, native fetch API client, Vitest, Vue Test Utils

---

## File Map

### Create

- `frontend/src/modules/member/activity/member-feedback-detail-page.vue`
- `frontend/src/modules/member/activity/member-feedback-write-page.vue`

### Modify

- `frontend/src/router/index.js`
- `frontend/src/api/member.js`
- `frontend/src/shared/utils/format.js`
- `frontend/src/modules/member/activity/activity-detail-page.vue`
- `frontend/src/modules/member/activity/my-activities-page.vue`
- `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

## Task 1: Extend Member API and Shared Formatting

**Files:**
- Modify: `frontend/src/api/member.js`
- Modify: `frontend/src/shared/utils/format.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing API tests**

```js
test('gets feedback detail for an activity', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 9 }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '4'
  });

  await api.getActivityFeedback(3);

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/activities/3/feedback',
    expect.any(Object)
  );
});

test('submits feedback with demo media ids', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 10 }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '4'
  });

  await api.submitActivityFeedback(3, {
    content: '现场互动组织得很顺。',
    imageFileIds: [4],
    videoFileIds: [5]
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/activities/3/feedback',
    expect.objectContaining({
      method: 'POST'
    })
  );
});

test('resubmits rejected feedback through the resubmit endpoint', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ feedbackId: 11 }));
  const api = createMemberApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '4'
  });

  await api.resubmitActivityFeedback(3, {
    content: '补充了更具体的现场感受。',
    imageFileIds: [],
    videoFileIds: []
  });

  expect(fetchSpy).toHaveBeenCalledWith(
    'http://localhost:3000/api/member/activities/3/feedback/resubmit',
    expect.objectContaining({
      method: 'POST'
    })
  );
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: FAIL because the feedback API methods do not exist yet.

- [ ] **Step 3: Implement the member feedback API methods**

```js
export function createMemberApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/member/activities', { params: query }),
    getMyActivities: (query = {}) => request('/api/member/my-activities', { params: query }),
    getActivityDetail: (activityId) => request(`/api/member/activities/${activityId}`),
    registerActivity: (activityId) =>
      request(`/api/member/activities/${activityId}/registrations`, { method: 'POST' }),
    getActivityFeedback: (activityId) =>
      request(`/api/member/activities/${activityId}/feedback`),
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
    getPointsLedger: (query = {}) => request('/api/member/points/ledger', { params: query })
  };
}
```

- [ ] **Step 4: Add feedback-related formatting helpers**

```js
const feedbackReviewStatusLabels = {
  approved: '已通过',
  pending: '待审核',
  rejected: '已驳回'
};

export function formatFeedbackReviewStatus(value) {
  return feedbackReviewStatusLabels[value] ?? value ?? '';
}

export function formatFeedbackMode({ canResubmitFeedback, canSubmitFeedback, feedbackReviewStatus } = {}) {
  if (canResubmitFeedback || feedbackReviewStatus === 'rejected') {
    return '重新填报';
  }

  if (canSubmitFeedback) {
    return '首次提交';
  }

  return '查看反馈';
}
```

- [ ] **Step 5: Re-run the tests**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: PASS for the new API-level tests.

## Task 2: Add Feedback Routes and Detail Page

**Files:**
- Create: `frontend/src/modules/member/activity/member-feedback-detail-page.vue`
- Modify: `frontend/src/router/index.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing detail-page tests**

```js
test('renders rejected feedback detail with reason and resubmit entry', async () => {
  mockFetchOnce({
    activityId: 1,
    activityTitle: '春季健步走',
    feedbackId: 6,
    content: '现场路线清晰，补给点安排也合理。',
    imageFileIds: [4],
    videoFileIds: [5],
    reviewStatus: 'rejected',
    rejectReason: '内容仍偏泛，请补充现场细节。',
    submittedAt: '2026-04-01 10:30:00'
  });

  const { wrapper } = await renderRoute('/activities/1/feedback');

  expect(wrapper.text()).toContain('已驳回');
  expect(wrapper.text()).toContain('内容仍偏泛，请补充现场细节。');
  expect(wrapper.text()).toContain('重新填报');
});

test('shows empty feedback state when no feedback exists', async () => {
  globalThis.fetch = vi.fn().mockRejectedValue(new Error('当前活动暂无反馈记录'));

  const { wrapper } = await renderRoute('/activities/1/feedback');

  expect(wrapper.text()).toContain('暂无反馈');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: FAIL because the route and page do not exist yet.

- [ ] **Step 3: Register the new feedback routes**

```js
const routes = [
  {
    component: ActivityListPage,
    path: '/activities'
  },
  {
    component: MyActivitiesPage,
    path: '/my-activities'
  },
  {
    component: ActivityDetailPage,
    path: '/activities/:activityId'
  },
  {
    component: MemberFeedbackDetailPage,
    path: '/activities/:activityId/feedback'
  },
  {
    component: MemberFeedbackWritePage,
    path: '/activities/:activityId/feedback/write'
  }
];
```

- [ ] **Step 4: Implement the feedback detail page**

```vue
<template>
  <MobilePage eyebrow="Member Feedback" :title="feedback?.activityTitle ?? '反馈详情'">
    <p v-if="errorMessage" class="feedback-page__error">{{ errorMessage }}</p>
    <EmptyState
      v-else-if="!feedback"
      title="暂无反馈"
      description="当前活动还没有可查看的反馈记录。"
    />
    <template v-else>
      <section class="feedback-panel">
        <div class="feedback-row">
          <span>审核状态</span>
          <strong>{{ formatFeedbackReviewStatus(feedback.reviewStatus) }}</strong>
        </div>
        <div class="feedback-row">
          <span>提交时间</span>
          <strong>{{ formatDateTime(feedback.submittedAt) }}</strong>
        </div>
      </section>
      <section class="feedback-panel">
        <h2>文字反馈</h2>
        <p>{{ feedback.content }}</p>
      </section>
      <section class="feedback-panel" v-if="feedback.rejectReason">
        <h2>驳回原因</h2>
        <p>{{ feedback.rejectReason }}</p>
      </section>
      <button
        v-if="feedback.reviewStatus === 'rejected'"
        type="button"
        class="feedback-primary"
        @click="router.push(`/activities/${activityId}/feedback/write`)"
      >
        重新填报
      </button>
    </template>
  </MobilePage>
</template>
```

- [ ] **Step 5: Re-run the tests**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: PASS for the detail route and rejected-detail scenarios.

## Task 3: Add Feedback Write Page with Demo Media Mapping

**Files:**
- Create: `frontend/src/modules/member/activity/member-feedback-write-page.vue`
- Modify: `frontend/src/shared/utils/format.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing submit-page tests**

```js
test('submits first feedback and redirects to the detail page', async () => {
  const fetchSpy = mockFetchSequence(
    { activityId: 1, activityTitle: '春季健步走', canSubmitFeedback: true, reviewStatus: null },
    { feedbackId: 21 },
    {
      activityId: 1,
      activityTitle: '春季健步走',
      feedbackId: 21,
      content: '活动现场组织有序。',
      imageFileIds: [4],
      videoFileIds: [5],
      reviewStatus: 'pending',
      submittedAt: '2026-04-02 09:00:00'
    }
  );

  const { wrapper, router } = await renderRoute('/activities/1/feedback/write');

  await wrapper.get('textarea').setValue('活动现场组织有序。');
  await wrapper.get('[value="image-4"]').setValue(true);
  await wrapper.get('[value="video-5"]').setValue(true);
  await wrapper.get('form').trigger('submit.prevent');
  await flushUi();

  expect(fetchSpy.mock.calls[1][0]).toContain('/api/member/activities/1/feedback');
  expect(router.currentRoute.value.fullPath).toBe('/activities/1/feedback');
});

test('resubmits rejected feedback through the resubmit endpoint', async () => {
  const fetchSpy = mockFetchSequence(
    {
      activityId: 1,
      activityTitle: '春季健步走',
      feedbackId: 18,
      content: '旧内容',
      reviewStatus: 'rejected',
      rejectReason: '请补充活动现场细节。'
    },
    { feedbackId: 19 },
    {
      activityId: 1,
      activityTitle: '春季健步走',
      feedbackId: 19,
      content: '补充了活动现场细节。',
      reviewStatus: 'pending',
      submittedAt: '2026-04-02 10:00:00'
    }
  );

  const { wrapper } = await renderRoute('/activities/1/feedback/write');

  await wrapper.get('textarea').setValue('补充了活动现场细节。');
  await wrapper.get('form').trigger('submit.prevent');
  await flushUi();

  expect(fetchSpy.mock.calls[1][0]).toContain('/api/member/activities/1/feedback/resubmit');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: FAIL because the write page is not implemented.

- [ ] **Step 3: Implement the demo media constants and write-page form**

```js
const demoImages = [
  { id: 'image-4', fileId: 4, label: '演示图片 1' },
  { id: 'image-6', fileId: 6, label: '演示图片 2' }
];

const demoVideos = [
  { id: 'video-5', fileId: 5, label: '演示视频 1' }
];
```

```vue
<form class="feedback-form" @submit.prevent="handleSubmit">
  <textarea
    v-model="content"
    class="feedback-textarea"
    placeholder="请填写更具体的活动感受、现场观察和建议。"
  />

  <section class="feedback-panel">
    <h2>演示图片素材</h2>
    <label v-for="item in demoImages" :key="item.id">
      <input v-model="selectedImageIds" type="checkbox" :value="item.fileId" :name="item.id" />
      {{ item.label }}
    </label>
  </section>

  <section class="feedback-panel">
    <h2>演示视频素材</h2>
    <label v-for="item in demoVideos" :key="item.id">
      <input v-model="selectedVideoIds" type="checkbox" :value="item.fileId" :name="item.id" />
      {{ item.label }}
    </label>
  </section>

  <button type="submit" class="feedback-primary" :disabled="submitting">
    {{ submitting ? '提交中...' : submitButtonLabel }}
  </button>
</form>
```

- [ ] **Step 4: Implement guarded submit behavior**

```js
const isResubmit = computed(() => feedbackSnapshot.value?.reviewStatus === 'rejected');

async function handleSubmit() {
  const payload = {
    content: content.value.trim(),
    imageFileIds: selectedImageIds.value,
    videoFileIds: selectedVideoIds.value
  };

  if (!payload.content) {
    errorMessage.value = '请先填写反馈内容';
    return;
  }

  submitting.value = true;
  errorMessage.value = '';

  try {
    if (isResubmit.value) {
      await memberApi.resubmitActivityFeedback(activityId.value, payload);
    } else {
      await memberApi.submitActivityFeedback(activityId.value, payload);
    }

    router.push(`/activities/${activityId.value}/feedback`);
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}
```

- [ ] **Step 5: Re-run the tests**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: PASS for first submit and resubmit behavior.

## Task 4: Wire Existing Pages into the Feedback Flow

**Files:**
- Modify: `frontend/src/modules/member/activity/activity-detail-page.vue`
- Modify: `frontend/src/modules/member/activity/my-activities-page.vue`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Write the failing navigation tests**

```js
test('activity detail links to the feedback write page when feedback can be submitted', async () => {
  mockFetchOnce({
    activityId: 1,
    title: '春季健步走',
    summary: '户外活动',
    location: '滨江步道',
    startAt: '2026-04-02 09:00:00',
    signupStatus: 'closed',
    registeredCount: 20,
    capacity: 50,
    registrationStatus: 'signed_in',
    canRegister: false,
    canSubmitFeedback: true,
    canResubmitFeedback: false,
    feedbackReviewStatus: null
  });

  const { wrapper } = await renderRoute('/activities/1');

  expect(wrapper.text()).toContain('去反馈');
  expect(wrapper.html()).toContain('/activities/1/feedback/write');
});

test('my activities shows a direct feedback detail action', async () => {
  mockFetchOnce({
    items: [
      {
        activityId: 1,
        title: '春季健步走',
        location: '滨江步道',
        startAt: '2026-04-02 09:00:00',
        registrationStatus: 'signed_in',
        signinStatus: 'signed_in',
        feedbackStatus: 'submitted',
        feedbackReviewStatus: 'pending',
        actionCode: 'view_feedback'
      }
    ],
    page: 1,
    pageSize: 10,
    total: 1
  });

  const { wrapper } = await renderRoute('/my-activities');

  expect(wrapper.html()).toContain('/activities/1/feedback');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: FAIL because the current pages do not expose these links.

- [ ] **Step 3: Update activity detail to expose feedback actions**

```vue
<RouterLink
  v-if="detail.canSubmitFeedback"
  class="activity-detail__primary activity-detail__link"
  :to="`/activities/${activityId}/feedback/write`"
>
  去反馈
</RouterLink>

<RouterLink
  v-else-if="detail.canResubmitFeedback"
  class="activity-detail__primary activity-detail__link"
  :to="`/activities/${activityId}/feedback/write`"
>
  重新填报
</RouterLink>

<RouterLink
  v-else-if="detail.feedbackStatus === 'submitted'"
  class="activity-detail__secondary activity-detail__link"
  :to="`/activities/${activityId}/feedback`"
>
  查看反馈
</RouterLink>
```

- [ ] **Step 4: Update my activities to render direct action links**

```vue
<div class="activity-card__footer">
  <span>{{ formatRegistrationStatus(item.registrationStatus) }}</span>
  <RouterLink
    class="activity-card__action"
    :to="resolveActionPath(item)"
  >
    {{ formatActionLabel(item.actionCode) }}
  </RouterLink>
</div>
```

```js
function resolveActionPath(item) {
  if (item.actionCode === 'submit_feedback' || item.actionCode === 'resubmit_feedback') {
    return `/activities/${item.activityId}/feedback/write`;
  }

  if (item.actionCode === 'view_feedback') {
    return `/activities/${item.activityId}/feedback`;
  }

  return `/activities/${item.activityId}`;
}
```

- [ ] **Step 5: Re-run the tests**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: PASS for the new navigation behavior.

## Task 5: Verify the End-to-End Frontend Slice

**Files:**
- Modify: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Run the focused member activity test file**

Run: `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`
Expected: PASS with all feedback-flow tests green.

- [ ] **Step 2: Run the full frontend test suite**

Run: `npm --workspace frontend run test`
Expected: PASS with no regressions in points, profile, or admin activity pages.

- [ ] **Step 3: Run the frontend lint check**

Run: `npm --workspace frontend run lint`
Expected: PASS with no new lint errors.

- [ ] **Step 4: Run the frontend production build**

Run: `npm --workspace frontend run build`
Expected: PASS and emit a production bundle to `frontend/dist/`.

- [ ] **Step 5: Review plan coverage**

Check that the implementation covers:
- feedback detail route
- feedback write route
- first submit flow
- rejected resubmit flow
- direct navigation from activity detail and my activities
- demo media mapping only, with no real upload logic

If any of these are missing after implementation, add the smallest follow-up patch before closing the task.
