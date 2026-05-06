<template>
  <MobilePage
    eyebrow="Admin Feedback"
    subtitle="查看当前活动的反馈记录。"
    title="反馈管理"
  >
    <div
      class="admin-feedbacks-page__filters"
      aria-label="反馈审核状态筛选"
    >
      <button
        v-for="filter in filters"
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
      description="当前活动暂无反馈记录。"
      title="暂无反馈"
    />

    <RouterLink
      v-for="item in feedbacks"
      v-else
      :key="item.feedbackId"
      class="admin-feedback-card"
      :to="`/admin/feedbacks/${item.feedbackId}`"
    >
      <div class="admin-feedback-card__header">
        <h2 class="admin-feedback-card__title">
          {{ item.userName }}
        </h2>
        <StatusBadge :tone="resolveReviewStatusTone(item.reviewStatus)">
          {{ formatFeedbackReviewStatus(item.reviewStatus) }}
        </StatusBadge>
      </div>

      <p class="admin-feedback-card__meta">
        {{ item.departmentName || '未填写部门' }}
      </p>
      <p class="admin-feedback-card__meta">
        第 {{ item.revisionNo ?? 0 }} 次反馈
      </p>
      <p class="admin-feedback-card__meta">
        提交时间：{{ formatDateTime(item.submittedAt) }}
      </p>
      <p class="admin-feedback-card__meta">
        积分发放：<StatusBadge :tone="resolvePointsGrantTone(item.pointsGrantStatus)">
          {{ formatPointsGrantStatus(item.pointsGrantStatus) }}
        </StatusBadge>
      </p>
      <p class="admin-feedback-card__meta">
        积分回滚：<StatusBadge :tone="resolvePointsReversalTone(item.pointsReversalStatus)">
          {{ formatPointsReversalStatus(item.pointsReversalStatus) }}
        </StatusBadge>
      </p>
      <p
        v-if="item.rejectReason"
        class="admin-feedback-card__reject"
      >
        驳回原因：{{ item.rejectReason }}
      </p>
    </RouterLink>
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

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const filters = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' }
];

const feedbacks = ref([]);
const errorMessage = ref('');
const loading = ref(true);
const selectedReviewStatus = ref('');
const activityId = computed(() => props.route?.params?.activityId);
let latestRequestId = 0;

function formatPointsGrantStatus(value) {
  const labels = {
    granted: '已发放',
    not_granted: '未发放',
    pending: '待发放'
  };

  return labels[value] ?? value ?? '';
}

function formatPointsReversalStatus(value) {
  const labels = {
    not_reversed: '未回滚',
    reversed: '已回滚',
    reversing: '回滚中'
  };

  return labels[value] ?? value ?? '';
}

function resolveReviewStatusTone(value) {
  if (value === 'approved') {
    return 'success';
  }

  if (value === 'rejected') {
    return 'danger';
  }

  return 'warning';
}

function resolvePointsGrantTone(value) {
  if (value === 'granted') {
    return 'success';
  }

  if (value === 'pending') {
    return 'warning';
  }

  return 'neutral';
}

function resolvePointsReversalTone(value) {
  if (value === 'reversed') {
    return 'danger';
  }

  if (value === 'reversing') {
    return 'warning';
  }

  return 'neutral';
}

function resolveErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === 'string' && error.trim()) {
    return error;
  }

  return '加载反馈失败';
}

async function loadFeedbacks(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    feedbacks.value = [];
    errorMessage.value = '';
    loading.value = false;
    return;
  }

  const requestId = ++latestRequestId;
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

    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    feedbacks.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    errorMessage.value = resolveErrorMessage(error);
    feedbacks.value = [];
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false;
    }
  }
}

async function handleReviewStatusChange(value) {
  if (value === selectedReviewStatus.value) {
    return;
  }

  selectedReviewStatus.value = value;
  await loadFeedbacks();
}

onMounted(loadFeedbacks);

watch(activityId, (nextActivityId, previousActivityId) => {
  if (nextActivityId && nextActivityId !== previousActivityId) {
    selectedReviewStatus.value = '';
    loadFeedbacks(nextActivityId);
  }
});
</script>

<style scoped>
.admin-feedbacks-page__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.admin-feedbacks-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.admin-feedbacks-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.admin-feedbacks-page__loading,
.admin-feedbacks-page__error {
  margin: 0;
}

.admin-feedbacks-page__loading {
  color: #64748b;
}

.admin-feedbacks-page__error {
  color: #b91c1c;
}

.admin-feedback-card {
  display: grid;
  gap: 0.45rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  color: inherit;
  text-decoration: none;
}

.admin-feedback-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-feedback-card__title,
.admin-feedback-card__meta,
.admin-feedback-card__reject {
  margin: 0;
}

.admin-feedback-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.admin-feedback-card__meta,
.admin-feedback-card__reject {
  color: #64748b;
  font-size: 0.92rem;
  line-height: 1.5;
}

.admin-feedback-card__reject {
  color: #b91c1c;
}
</style>
