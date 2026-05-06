<template>
  <MobilePage
    eyebrow="Admin Activities"
    :title="title"
    :subtitle="subtitle"
  >
    <p
      v-if="pageError"
      class="admin-activity-form-page__error"
    >
      {{ pageError }}
    </p>

    <AdminActivityForm
      v-else
      :error-message="submitError"
      :initial-value="initialValue"
      :loading="loading"
      :submit-label="submitLabel"
      @submit="handleSubmit"
    />
  </MobilePage>
</template>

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
const title = computed(() => (isEditMode.value ? '编辑活动' : '新建活动'));
const subtitle = computed(() =>
  isEditMode.value ? '更新活动信息并保存修改。' : '填写活动基础信息并创建活动。'
);
const submitLabel = computed(() => (isEditMode.value ? '保存修改' : '创建活动'));
const initialValue = ref({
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
const loading = ref(false);
const pageError = ref('');
const submitError = ref('');

function normalizeGalleryFileIds(rawValue) {
  if (!rawValue.trim()) {
    return [];
  }

  const parsedValues = rawValue
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => Number.parseInt(value, 10));

  if (parsedValues.some((value) => Number.isNaN(value) || value <= 0)) {
    throw new Error('图集文件 ID 必须是正整数');
  }

  return parsedValues;
}

function normalizePayload(formValue) {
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

  return payload;
}

function mapDetailToForm(detail) {
  return {
    title: detail.title ?? '',
    summary: detail.summary ?? '',
    content: detail.content ?? '',
    location: detail.location ?? '',
    coverFileId: String(detail.coverFileId ?? ''),
    galleryFileIds: Array.isArray(detail.galleryFileIds) ? detail.galleryFileIds.join(', ') : '',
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
}

async function loadActivityDetail() {
  if (!isEditMode.value) {
    return;
  }

  loading.value = true;
  pageError.value = '';

  try {
    const detail = await adminApi.getActivityDetail(props.route.params.activityId);
    initialValue.value = mapDetailToForm(detail);
  } catch (error) {
    pageError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function handleSubmit(formValue) {
  submitError.value = '';

  try {
    const payload = normalizePayload(formValue);

    loading.value = true;

    if (isEditMode.value) {
      await adminApi.updateActivity(props.route.params.activityId, payload);
    } else {
      await adminApi.createActivity(payload);
    }

    await router.push('/admin/activities');
  } catch (error) {
    submitError.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadActivityDetail);
</script>

<style scoped>
.admin-activity-form-page__error {
  margin: 0;
  color: #b91c1c;
}
</style>
