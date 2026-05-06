# 管理员活动运营闭环前端 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为管理员补齐活动创建、活动编辑、报名名单、签到记录四个页面，并把活动管理页升级为完整运营入口页。

**Architecture:** 延续当前仓库的轻量前后端结构。后端只补一个管理员单活动详情只读接口，用于编辑页回填；前端在 `frontend/src/modules/admin/activity` 下新增表单页和两类只读列表页，并在现有活动管理页补齐新建、编辑、报名、签到、反馈四个入口。页面继续采用本地 `loading / error / data` 状态，不引入全局表单框架、消息系统或上传基础设施。

**Tech Stack:** Vue 3、现有自定义 Router、Vitest、@vue/test-utils、Express、better-sqlite3

---

## 实施说明

- 当前目录不是 Git 工作树，下面每个任务仍按逻辑分段给出 `git add` / `git commit` 命令；若环境仍不是 Git 仓库，则跳过提交步骤，只执行代码与测试变更。

## 文件结构

### 计划修改文件

- Modify: `backend/src/modules/admin/admin.handlers.js`
- Modify: `backend/src/modules/admin/admin.routes.js`
- Modify: `backend/src/modules/admin/admin.service.js`
- Modify: `backend/tests/admin-feedback.test.js`
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/admin/activity/admin-activities-page.vue`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `frontend/src/shared/utils/format.js`
- Modify: `README.md`

### 计划新增文件

- Create: `frontend/src/modules/admin/activity/admin-activity-form-page.vue`
- Create: `frontend/src/modules/admin/activity/admin-activity-registrations-page.vue`
- Create: `frontend/src/modules/admin/activity/admin-activity-signins-page.vue`
- Create: `frontend/src/modules/admin/activity/components/admin-activity-form.vue`

---

### Task 1: 补齐管理员单活动详情只读接口

**Files:**
- Modify: `backend/src/modules/admin/admin.handlers.js`
- Modify: `backend/src/modules/admin/admin.routes.js`
- Modify: `backend/src/modules/admin/admin.service.js`
- Modify: `backend/tests/admin-feedback.test.js`

- [ ] **Step 1: 先写失败测试，锁定详情接口返回结构**

在 `backend/tests/admin-feedback.test.js` 追加单活动详情测试：

```js
import { createGetAdminActivityDetailHandler } from '../src/modules/admin/admin.handlers.js';
```

```js
test('returns admin activity detail for form backfill', async () => {
  const handler = createGetAdminActivityDetailHandler();
  const response = createMockResponse();
  const next = vi.fn();
  const request = createAdminRequest({
    params: {
      activityId: '1'
    },
    app: {
      locals: {
        db,
        env
      }
    }
  });

  await handler(request, response, next);

  expect(next).not.toHaveBeenCalled();
  expect(response.statusCode).toBe(200);
  expect(response.body).toMatchObject({
    activityId: 1,
    title: '春季健步行',
    coverFileId: 1,
    capacity: 100,
    signupStatus: 'closed',
    feedbackEnabled: true
  });
  expect(Array.isArray(response.body.galleryFileIds)).toBe(true);
});

test('returns 404 when admin activity detail does not exist', async () => {
  const handler = createGetAdminActivityDetailHandler();
  const response = createMockResponse();
  const next = vi.fn();
  const request = createAdminRequest({
    params: {
      activityId: '999'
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
    message: 'Activity not found',
    statusCode: 404
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace backend run test -- admin-feedback.test.js`

Expected: FAIL，提示 `createGetAdminActivityDetailHandler` 未定义。

- [ ] **Step 3: 写最小实现**

在 `backend/src/modules/admin/admin.service.js` 增加映射函数和服务：

```js
function mapAdminActivityDetail(row, galleryRows) {
  return {
    activityId: row.id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    location: row.location,
    coverFileId: row.cover_file_id,
    galleryFileIds: galleryRows.map((item) => item.file_id),
    startAt: row.start_at,
    endAt: row.end_at,
    signupStartAt: row.signup_start_at,
    signupEndAt: row.signup_end_at,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    status: row.status,
    signupStatus: row.signup_status,
    feedbackEnabled: Boolean(row.feedback_enabled),
    feedbackStartAt: row.feedback_start_at,
    feedbackEndAt: row.feedback_end_at
  };
}

export function getAdminActivityDetail(db, activityId) {
  const numericActivityId = Number.parseInt(activityId, 10);

  if (Number.isNaN(numericActivityId) || numericActivityId <= 0) {
    throw createHttpError(400, 'Invalid activity id');
  }

  const activity = findActivityByIdForAdmin(db, numericActivityId);

  if (!activity) {
    throw createHttpError(404, 'Activity not found');
  }

  const galleryFileIds = db.prepare(
    `
      SELECT file_id
      FROM activity_media
      WHERE activity_id = ?
        AND purpose = 'gallery'
      ORDER BY sort ASC, id ASC
    `
  ).all(numericActivityId);

  return mapAdminActivityDetail(activity, galleryFileIds);
}
```

在 `backend/src/modules/admin/admin.handlers.js` 增加 handler：

```js
import {
  getAdminActivityDetail,
  // ...existing exports
} from './admin.service.js';
```

```js
export function createGetAdminActivityDetailHandler() {
  return (req, res, next) => {
    try {
      const payload = getAdminActivityDetail(req.app.locals.db, req.params.activityId);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
```

在 `backend/src/modules/admin/admin.routes.js` 注册路由：

```js
router.get('/activities/:activityId', createGetAdminActivityDetailHandler());
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace backend run test -- admin-feedback.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add backend/src/modules/admin/admin.handlers.js backend/src/modules/admin/admin.routes.js backend/src/modules/admin/admin.service.js backend/tests/admin-feedback.test.js
git commit -m "feat: add admin activity detail api"
```

---

### Task 2: 扩展管理员活动 API 与受保护路由

**Files:**
- Modify: `frontend/src/api/admin.js`
- Modify: `frontend/src/router/index.js`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

- [ ] **Step 1: 先写失败测试，锁定 API、入口和守卫**

在 `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js` 增加 API 与路由测试：

```js
import { createAdminApi } from '../../../../api/admin.js';
```

```js
test('requests admin activity detail, registrations and signins through dedicated endpoints', async () => {
  const fetchSpy = vi.fn().mockResolvedValue(createJsonResponse({}));
  const api = createAdminApi({
    baseUrl: 'http://localhost:3000',
    fetchImpl: fetchSpy,
    userId: '1'
  });

  await api.getActivityDetail(3);
  await api.getActivityRegistrations(3, { page: 1, pageSize: 20 });
  await api.getActivitySignins(3, { page: 1, pageSize: 20 });

  expect(fetchSpy).toHaveBeenNthCalledWith(
    1,
    'http://localhost:3000/api/admin/activities/3',
    expect.any(Object)
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    2,
    'http://localhost:3000/api/admin/activities/3/registrations?page=1&pageSize=20',
    expect.any(Object)
  );
  expect(fetchSpy).toHaveBeenNthCalledWith(
    3,
    'http://localhost:3000/api/admin/activities/3/signins?page=1&pageSize=20',
    expect.any(Object)
  );
});

test('redirects a member away from the new admin activity routes', async () => {
  let result = await renderRoute('/admin/activities/create', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/edit', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/registrations', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');

  result.wrapper.unmount();
  result.router.dispose();

  result = await renderRoute('/admin/activities/1/signins', { userId: '2' });
  expect(result.router.currentRoute.value.fullPath).toBe('/me');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: FAIL，提示 `getActivityDetail`、`getActivityRegistrations`、`getActivitySignins` 未定义，或新增路由未注册。

- [ ] **Step 3: 写最小实现**

在 `frontend/src/api/admin.js` 增加方法：

```js
export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getActivityDetail: (activityId) => request(`/api/admin/activities/${activityId}`),
    createActivity: (body) =>
      request('/api/admin/activities', {
        body,
        method: 'POST'
      }),
    updateActivity: (activityId, body) =>
      request(`/api/admin/activities/${activityId}`, {
        body,
        method: 'PUT'
      }),
    getActivityRegistrations: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/registrations`, { params: query }),
    getActivitySignins: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/signins`, { params: query }),
    // ...existing methods
  };
}
```

在 `frontend/src/router/index.js` 新增页面导入和路由：

```js
import AdminActivityFormPage from '../modules/admin/activity/admin-activity-form-page.vue';
import AdminActivityRegistrationsPage from '../modules/admin/activity/admin-activity-registrations-page.vue';
import AdminActivitySigninsPage from '../modules/admin/activity/admin-activity-signins-page.vue';
```

```js
{
  component: AdminActivityFormPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/activities/create'
},
{
  component: AdminActivityFormPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/activities/:activityId/edit'
},
{
  component: AdminActivityRegistrationsPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/activities/:activityId/registrations'
},
{
  component: AdminActivitySigninsPage,
  meta: {
    requiresAdmin: true
  },
  path: '/admin/activities/:activityId/signins'
},
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/api/admin.js frontend/src/router/index.js frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js
git commit -m "feat: add admin activity routes and api"
```

---

### Task 3: 实现活动创建与编辑表单页

**Files:**
- Create: `frontend/src/modules/admin/activity/components/admin-activity-form.vue`
- Create: `frontend/src/modules/admin/activity/admin-activity-form-page.vue`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `frontend/src/shared/utils/format.js`

- [ ] **Step 1: 先写失败测试，锁定创建/编辑表单行为**

在 `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js` 追加创建与编辑测试：

```js
test('renders activity create page and submits normalized payload', async () => {
  globalThis.fetch = vi.fn().mockResolvedValueOnce(
    createJsonResponse({
      activityId: 8,
      title: '新职工观影会',
      status: 'draft',
      signupStatus: 'not_started',
      feedbackEnabled: false
    })
  );

  const { wrapper, router } = await renderRoute('/admin/activities/create', { userId: '1' });

  await wrapper.find('input[name="title"]').setValue('新职工观影会');
  await wrapper.find('textarea[name="summary"]').setValue('工会观影活动');
  await wrapper.find('textarea[name="content"]').setValue('集中观影与交流');
  await wrapper.find('input[name="location"]').setValue('职工活动室');
  await wrapper.find('input[name="coverFileId"]').setValue('8');
  await wrapper.find('input[name="galleryFileIds"]').setValue('9, 10');
  await wrapper.find('input[name="startAt"]').setValue('2026-05-01 14:00:00');
  await wrapper.find('input[name="endAt"]').setValue('2026-05-01 16:00:00');
  await wrapper.find('input[name="signupStartAt"]').setValue('2026-04-20 09:00:00');
  await wrapper.find('input[name="signupEndAt"]').setValue('2026-04-28 18:00:00');
  await wrapper.find('input[name="capacity"]').setValue('80');
  await wrapper.find('input[name="feedbackEnabled"][value="false"]').setChecked();
  await wrapper.find('input[name="publishNow"][value="false"]').setChecked();
  await wrapper.find('form').trigger('submit.prevent');

  expect(globalThis.fetch).toHaveBeenCalledWith(
    '/api/admin/activities',
    expect.objectContaining({
      body: JSON.stringify({
        title: '新职工观影会',
        summary: '工会观影活动',
        content: '集中观影与交流',
        location: '职工活动室',
        coverFileId: 8,
        galleryFileIds: [9, 10],
        startAt: '2026-05-01 14:00:00',
        endAt: '2026-05-01 16:00:00',
        signupStartAt: '2026-04-20 09:00:00',
        signupEndAt: '2026-04-28 18:00:00',
        capacity: 80,
        feedbackEnabled: false,
        publishNow: false
      }),
      method: 'POST'
    })
  );
  expect(router.currentRoute.value.fullPath).toBe('/admin/activities');
});

test('loads activity detail on the edit page and updates activity', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 3,
        title: '职工读书分享会',
        summary: '原摘要',
        content: '原内容',
        location: '职工书屋',
        coverFileId: 3,
        galleryFileIds: [2],
        startAt: '2026-04-09 19:00:00',
        endAt: '2026-04-09 21:00:00',
        signupStartAt: '2026-03-25 09:00:00',
        signupEndAt: '2026-04-08 18:00:00',
        capacity: 50,
        feedbackEnabled: true,
        feedbackStartAt: '2026-04-09 21:00:00',
        feedbackEndAt: '2026-04-20 23:59:59',
        status: 'published',
        signupStatus: 'open'
      })
    )
    .mockResolvedValueOnce(
      createJsonResponse({
        activityId: 3,
        title: '职工读书分享会升级版',
        status: 'published',
        signupStatus: 'open',
        feedbackEnabled: true
      })
    );

  const { wrapper } = await renderRoute('/admin/activities/3/edit', { userId: '1' });

  expect(wrapper.find('input[name="title"]').element.value).toBe('职工读书分享会');

  await wrapper.find('input[name="title"]').setValue('职工读书分享会升级版');
  await wrapper.find('form').trigger('submit.prevent');

  expect(globalThis.fetch).toHaveBeenNthCalledWith(
    2,
    '/api/admin/activities/3',
    expect.objectContaining({
      method: 'PUT'
    })
  );
});

test('blocks submit when gallery file ids contain invalid values', async () => {
  globalThis.fetch = vi.fn();

  const { wrapper } = await renderRoute('/admin/activities/create', { userId: '1' });

  await wrapper.find('input[name="title"]').setValue('非法图集示例');
  await wrapper.find('input[name="galleryFileIds"]').setValue('2, abc');
  await wrapper.find('form').trigger('submit.prevent');

  expect(wrapper.text()).toContain('图集文件 ID 必须是正整数');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: FAIL，提示缺少表单页或输入控件。

- [ ] **Step 3: 写最小实现**

创建表单组件 `frontend/src/modules/admin/activity/components/admin-activity-form.vue`：

```vue
<script setup>
import { computed, reactive, watch } from 'vue';

const props = defineProps({
  loading: Boolean,
  mode: {
    type: String,
    default: 'create'
  },
  modelValue: {
    type: Object,
    required: true
  },
  submitLabel: {
    type: String,
    default: '保存'
  },
  submitError: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['submit']);

const form = reactive({
  title: '',
  summary: '',
  content: '',
  location: '',
  coverFileId: '',
  galleryFileIds: '',
  startAt: '',
  endAt: '',
  signupStartAt: '',
  signupEndAt: '',
  capacity: '',
  feedbackEnabled: true,
  feedbackStartAt: '',
  feedbackEndAt: '',
  publishNow: false
});

watch(
  () => props.modelValue,
  (value) => {
    Object.assign(form, value);
  },
  { deep: true, immediate: true }
);

const heading = computed(() => (props.mode === 'edit' ? '编辑活动' : '新建活动'));

function handleSubmit() {
  emit('submit', { ...form });
}
</script>
```

创建页面 `frontend/src/modules/admin/activity/admin-activity-form-page.vue`，最小逻辑如下：

```vue
<script setup>
import { computed, onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import { useRouter } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import AdminActivityForm from './components/admin-activity-form.vue';

const props = defineProps({
  route: {
    type: Object,
    required: true
  }
});

const router = useRouter();
const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const isEditMode = computed(() => Boolean(props.route.params.activityId));
const loading = ref(false);
const pageError = ref('');
const submitError = ref('');
const initialForm = ref({
  title: '',
  summary: '',
  content: '',
  location: '',
  coverFileId: '',
  galleryFileIds: '',
  startAt: '',
  endAt: '',
  signupStartAt: '',
  signupEndAt: '',
  capacity: '',
  feedbackEnabled: true,
  feedbackStartAt: '',
  feedbackEndAt: '',
  publishNow: false
});

function normalizeGalleryFileIds(rawValue) {
  if (!rawValue.trim()) {
    return [];
  }

  const items = rawValue.split(',').map((value) => value.trim()).filter(Boolean);
  const parsed = items.map((value) => Number.parseInt(value, 10));

  if (parsed.some((value) => Number.isNaN(value) || value <= 0)) {
    throw new Error('图集文件 ID 必须是正整数');
  }

  return parsed;
}

async function handleSubmit(formValue) {
  submitError.value = '';
  loading.value = true;

  try {
    const payload = {
      title: formValue.title.trim(),
      summary: formValue.summary.trim(),
      content: formValue.content.trim(),
      location: formValue.location.trim(),
      coverFileId: Number.parseInt(formValue.coverFileId, 10),
      galleryFileIds: normalizeGalleryFileIds(formValue.galleryFileIds),
      startAt: formValue.startAt.trim(),
      endAt: formValue.endAt.trim(),
      signupStartAt: formValue.signupStartAt.trim(),
      signupEndAt: formValue.signupEndAt.trim(),
      capacity: Number.parseInt(formValue.capacity, 10),
      feedbackEnabled: Boolean(formValue.feedbackEnabled),
      publishNow: Boolean(formValue.publishNow)
    };

    if (payload.feedbackEnabled) {
      payload.feedbackStartAt = formValue.feedbackStartAt.trim();
      payload.feedbackEndAt = formValue.feedbackEndAt.trim();
    }

    if (isEditMode.value) {
      await adminApi.updateActivity(props.route.params.activityId, payload);
    } else {
      await adminApi.createActivity(payload);
    }

    router.push('/admin/activities');
  } catch (error) {
    submitError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function loadActivityDetail() {
  if (!isEditMode.value) {
    return;
  }

  loading.value = true;
  pageError.value = '';

  try {
    const detail = await adminApi.getActivityDetail(props.route.params.activityId);
    initialForm.value = {
      title: detail.title ?? '',
      summary: detail.summary ?? '',
      content: detail.content ?? '',
      location: detail.location ?? '',
      coverFileId: String(detail.coverFileId ?? ''),
      galleryFileIds: (detail.galleryFileIds ?? []).join(', '),
      startAt: detail.startAt ?? '',
      endAt: detail.endAt ?? '',
      signupStartAt: detail.signupStartAt ?? '',
      signupEndAt: detail.signupEndAt ?? '',
      capacity: String(detail.capacity ?? ''),
      feedbackEnabled: Boolean(detail.feedbackEnabled),
      feedbackStartAt: detail.feedbackStartAt ?? '',
      feedbackEndAt: detail.feedbackEndAt ?? '',
      publishNow: detail.status !== 'draft'
    };
  } catch (error) {
    pageError.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadActivityDetail);
</script>
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add frontend/src/modules/admin/activity/components/admin-activity-form.vue frontend/src/modules/admin/activity/admin-activity-form-page.vue frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js
git commit -m "feat: add admin activity form pages"
```

---

### Task 4: 实现报名名单页、签到记录页与活动管理入口升级

**Files:**
- Create: `frontend/src/modules/admin/activity/admin-activity-registrations-page.vue`
- Create: `frontend/src/modules/admin/activity/admin-activity-signins-page.vue`
- Modify: `frontend/src/modules/admin/activity/admin-activities-page.vue`
- Modify: `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`
- Modify: `README.md`

- [ ] **Step 1: 先写失败测试，锁定入口和只读列表页**

在 `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js` 追加列表页与入口测试：

```js
test('shows create, edit, registration, signin and feedback links on admin activities page', async () => {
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

  expect(wrapper.find('a[href="/admin/activities/create"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/edit"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/registrations"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/signins"]').exists()).toBe(true);
  expect(wrapper.find('a[href="/admin/activities/3/feedbacks"]').exists()).toBe(true);
});

test('renders registration list page with member progress fields', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    createJsonResponse({
      items: [
        {
          registrationId: 1,
          userId: 2,
          userName: '张三',
          mobile: '13900000002',
          departmentName: '办公室',
          registrationStatus: 'signed_in',
          registeredAt: '2026-03-01 10:00:00',
          signinStatus: 'success',
          signinAt: '2026-03-10 09:01:00',
          feedbackStatus: 'approved'
        }
      ],
      page: 1,
      pageSize: 20,
      total: 1
    })
  );

  const { wrapper } = await renderRoute('/admin/activities/1/registrations', { userId: '1' });

  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('13900000002');
  expect(wrapper.text()).toContain('已签到');
  expect(wrapper.text()).toContain('已通过');
});

test('renders signin list page with signin method and empty state', async () => {
  globalThis.fetch = vi
    .fn()
    .mockResolvedValueOnce(
      createJsonResponse({
        items: [],
        page: 1,
        pageSize: 20,
        total: 0
      })
    );

  const { wrapper } = await renderRoute('/admin/activities/1/signins', { userId: '1' });

  expect(wrapper.text()).toContain('暂无签到记录');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: FAIL，提示新增链接或页面未实现。

- [ ] **Step 3: 写最小实现**

把 `frontend/src/modules/admin/activity/admin-activities-page.vue` 改成完整入口页：

```vue
<RouterLink
  class="admin-activities-page__create-link"
  to="/admin/activities/create"
>
  新建活动
</RouterLink>
```

```vue
<div class="admin-activity-card__actions">
  <RouterLink :to="`/admin/activities/${item.activityId}/edit`">
    编辑活动
  </RouterLink>
  <RouterLink :to="`/admin/activities/${item.activityId}/registrations`">
    报名名单
  </RouterLink>
  <RouterLink :to="`/admin/activities/${item.activityId}/signins`">
    签到记录
  </RouterLink>
  <RouterLink :to="`/admin/activities/${item.activityId}/feedbacks`">
    反馈管理
  </RouterLink>
</div>
```

创建报名名单页 `frontend/src/modules/admin/activity/admin-activity-registrations-page.vue`：

```vue
<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    required: true
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const items = ref([]);
const loading = ref(true);
const errorMessage = ref('');

async function loadRegistrations() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getActivityRegistrations(props.route.params.activityId, {
      page: 1,
      pageSize: 20
    });
    items.value = response?.items ?? [];
  } catch (error) {
    items.value = [];
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadRegistrations);
</script>
```

创建签到记录页 `frontend/src/modules/admin/activity/admin-activity-signins-page.vue`：

```vue
<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus, formatSigninMethod } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    required: true
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const items = ref([]);
const loading = ref(true);
const errorMessage = ref('');

async function loadSignins() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getActivitySignins(props.route.params.activityId, {
      page: 1,
      pageSize: 20
    });
    items.value = response?.items ?? [];
  } catch (error) {
    items.value = [];
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadSignins);
</script>
```

在 `frontend/src/shared/utils/format.js` 增加最小格式化：

```js
export function formatFeedbackReviewStatus(value) {
  const labels = {
    approved: '已通过',
    pending: '待审核',
    rejected: '已驳回',
    not_submitted: '未提交'
  };

  return labels[value] ?? value ?? '';
}

export function formatSigninMethod(value) {
  const labels = {
    manual: '人工核销',
    qr: '扫码签到'
  };

  return labels[value] ?? value ?? '';
}
```

在 `README.md` 的“当前前端已实现页面”中补充：

```md
- 管理员端：`/admin/activities`、`/admin/activities/create`、`/admin/activities/:activityId/edit`、`/admin/activities/:activityId/registrations`、`/admin/activities/:activityId/signins`、`/admin/activities/:activityId/feedbacks`、`/admin/feedbacks/:feedbackId`、`/admin/rewards`、`/admin/reward-redemptions`、`/admin/reward-redemptions/:id`、`/admin/points/rules`、`/admin/points/ledger`
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

- [ ] **Step 5: 跑本轮回归**

Run: `npm --workspace backend run test -- admin-feedback.test.js admin-activities-write.test.js`

Expected: PASS

Run: `npm --workspace frontend run test -- src/modules/admin/activity/__tests__/admin-activities-page.test.js`

Expected: PASS

Run: `npm run test`

Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add frontend/src/modules/admin/activity/admin-activities-page.vue frontend/src/modules/admin/activity/admin-activity-registrations-page.vue frontend/src/modules/admin/activity/admin-activity-signins-page.vue frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js frontend/src/shared/utils/format.js README.md
git commit -m "feat: complete admin activity operations pages"
```

---

## 自检

- Spec coverage: 已覆盖活动创建、活动编辑、报名名单、签到记录、活动管理入口改造，以及编辑页所需的单活动详情接口。
- Placeholder scan: 未使用 `TODO`、`TBD`、`implement later`、`similar to` 等占位词。
- Type consistency: 前后端统一使用 `activityId`、`coverFileId`、`galleryFileIds`、`signupStatus`、`feedbackEnabled` 等字段名；前端列表页按现有测试中已经存在的 `registrationStatus`、`signinStatus`、`feedbackStatus` 读取。
