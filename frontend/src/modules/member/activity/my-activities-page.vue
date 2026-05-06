<template>
  <MobilePage
    eyebrow="Member Progress"
    title="我的活动"
  >
    <div
      class="activity-page__filters"
      aria-label="我的活动筛选"
    >
      <button
        v-for="filter in filters"
        :key="filter.value"
        :class="['activity-page__filter', { 'is-active': filter.value === activeFilter }]"
        type="button"
        @click="handleFilterChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="errorMessage"
      class="activity-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!activities.length"
      description="还没有符合当前筛选条件的活动记录。"
      title="暂无活动进度"
    />

    <article
      v-for="item in activities"
      :key="item.activityId"
      class="activity-card"
    >
      <RouterLink
        class="activity-card__body"
        :to="`/activities/${item.activityId}`"
      >
        <div class="activity-card__header">
          <h2 class="activity-card__title">
            {{ item.title }}
          </h2>
          <StatusBadge tone="warning">
            {{ resolveStatusLabel(item) }}
          </StatusBadge>
        </div>

        <p class="activity-card__meta">
          {{ formatDateTime(item.startAt) }}
        </p>
        <p class="activity-card__meta">
          {{ item.location }}
        </p>
      </RouterLink>

      <div class="activity-card__footer">
        <span>{{ formatRegistrationStatus(item.registrationStatus) }}</span>
        <RouterLink
          class="activity-card__action"
          :to="resolveActionPath(item)"
        >
          {{ formatActionLabel(item.actionCode) }}
        </RouterLink>
      </div>
    </article>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { RouterLink } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import StatusBadge from '../../../shared/components/status-badge.vue';
import { session } from '../../../shared/stores/session.js';
import {
  formatActionLabel,
  formatDateTime,
  formatMyActivityStatus,
  formatRegistrationStatus
} from '../../../shared/utils/format.js';

const filters = [
  { label: '全部', value: '' },
  { label: '待签到', value: 'registered' },
  { label: '待反馈', value: 'signed_in' },
  { label: '待审核', value: 'feedback_submitted' },
  { label: '已驳回', value: 'feedback_rejected' },
  { label: '已完成', value: 'feedback_approved' }
];

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const activeFilter = ref('');
const activities = ref([]);
const errorMessage = ref('');
let latestRequestId = 0;

function resolveStatusLabel(item) {
  return formatMyActivityStatus({
    feedbackReviewStatus: item.feedbackReviewStatus,
    feedbackStatus: item.feedbackStatus,
    registrationStatus: item.registrationStatus,
    signinStatus: item.signinStatus
  });
}

function resolveActionPath(item) {
  switch (item.actionCode) {
    case 'submit_feedback':
    case 'resubmit_feedback':
      return `/activities/${item.activityId}/feedback/write`;
    case 'view_feedback':
      return `/activities/${item.activityId}/feedback`;
    default:
      return `/activities/${item.activityId}`;
  }
}

async function loadActivities() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';

  try {
    const response = await memberApi.getMyActivities({
      page: 1,
      pageSize: 10,
      status: activeFilter.value || undefined
    });

    if (requestId !== latestRequestId) {
      return;
    }

    activities.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    activities.value = [];
  }
}

async function handleFilterChange(value) {
  if (value === activeFilter.value) {
    return;
  }

  activeFilter.value = value;
  await loadActivities();
}

onMounted(loadActivities);
</script>

<style scoped>
.activity-page__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.activity-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.activity-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.activity-page__error {
  margin: 0;
  color: #b91c1c;
}

.activity-card {
  display: grid;
  gap: 0.55rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  color: inherit;
  text-decoration: none;
}

.activity-card__body {
  color: inherit;
  text-decoration: none;
}

.activity-card__header,
.activity-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.activity-card__title,
.activity-card__meta {
  margin: 0;
}

.activity-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.activity-card__meta,
.activity-card__footer {
  color: #64748b;
  font-size: 0.92rem;
}

.activity-card__action {
  color: #0f172a;
  font-weight: 700;
  text-decoration: none;
}
</style>
