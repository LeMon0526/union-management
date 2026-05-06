<template>
  <MobilePage
    eyebrow="Admin Rewards"
    :title="title"
    :subtitle="subtitle"
  >
    <p
      v-if="pageError"
      class="admin-reward-form-page__error"
    >
      {{ pageError }}
    </p>

    <AdminRewardForm
      v-else
      :disable-points-cost="isEditMode"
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
import AdminRewardForm from './components/admin-reward-form.vue';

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

const isEditMode = computed(() => Boolean(props.route.params.rewardId));
const title = computed(() => (isEditMode.value ? '编辑奖品' : '新建奖品'));
const subtitle = computed(() =>
  isEditMode.value ? '更新奖品库存与展示信息。' : '填写奖品基础信息并创建奖品。'
);
const submitLabel = computed(() => (isEditMode.value ? '保存修改' : '创建奖品'));
const initialValue = ref({
  name: '',
  description: '',
  level: '',
  pointsCost: '',
  stock: '',
  coverFileId: '',
  galleryFileIds: '',
  exchangeStartAt: '',
  exchangeEndAt: '',
  status: 'enabled',
  sort: ''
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
  return {
    name: formValue.name.trim(),
    description: formValue.description.trim(),
    level: formValue.level.trim(),
    pointsCost: Number.parseInt(formValue.pointsCost, 10),
    stock: Number.parseInt(formValue.stock, 10),
    coverFileId: Number.parseInt(formValue.coverFileId, 10),
    galleryFileIds: normalizeGalleryFileIds(formValue.galleryFileIds),
    exchangeStartAt: formValue.exchangeStartAt.trim(),
    exchangeEndAt: formValue.exchangeEndAt.trim(),
    status: formValue.status,
    sort: Number.parseInt(formValue.sort, 10)
  };
}

function mapDetailToForm(detail) {
  return {
    name: detail.name ?? '',
    description: detail.description ?? '',
    level: detail.level ?? '',
    pointsCost: String(detail.pointsCost ?? ''),
    stock: String(detail.stock ?? ''),
    coverFileId: String(detail.coverFileId ?? ''),
    galleryFileIds: Array.isArray(detail.galleryFileIds) ? detail.galleryFileIds.join(', ') : '',
    exchangeStartAt: detail.exchangeStartAt ?? '',
    exchangeEndAt: detail.exchangeEndAt ?? '',
    status: detail.status ?? 'enabled',
    sort: String(detail.sort ?? 0)
  };
}

async function loadRewardDetail() {
  if (!isEditMode.value) {
    return;
  }

  loading.value = true;
  pageError.value = '';

  try {
    const detail = await adminApi.getRewardDetail(props.route.params.rewardId);
    initialValue.value = mapDetailToForm(detail);
  } catch (error) {
    pageError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function handleSubmit(formValue) {
  submitError.value = '';
  loading.value = true;

  try {
    const payload = normalizePayload(formValue);

    if (isEditMode.value) {
      await adminApi.updateReward(props.route.params.rewardId, payload);
    } else {
      await adminApi.createReward(payload);
    }

    await router.push('/admin/rewards');
  } catch (error) {
    submitError.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadRewardDetail);
</script>

<style scoped>
.admin-reward-form-page__error {
  margin: 0;
  color: #b91c1c;
}
</style>
