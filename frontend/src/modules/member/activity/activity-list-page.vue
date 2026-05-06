<template>
  <MobilePage
    eyebrow="Member Activities"
    title="活动"
  >
    <div
      class="activity-page__filters"
      aria-label="活动筛选"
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
      description="当前没有可展示的活动，稍后再来查看。"
      title="暂无活动"
    />

    <RouterLink
      v-for="item in activities"
      :key="item.activityId"
      class="activity-card"
      :to="`/activities/${item.activityId}`"
    >
      <div class="activity-card__header">
        <h2 class="activity-card__title">
          {{ item.title }}
        </h2>
        <StatusBadge tone="success">
          {{ formatSignupStatus(item.signupStatus) }}
        </StatusBadge>
      </div>

      <p class="activity-card__meta">
        {{ formatDateTime(item.startAt) }}
      </p>
      <p class="activity-card__meta">
        {{ item.location }}
      </p>
      <div class="activity-card__footer">
        <span>{{ formatRegistrationStatus(item.currentUserRegistrationStatus) }}</span>
        <span>{{ formatCapacity(item.registeredCount, item.capacity) }}</span>
      </div>
    </RouterLink>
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
  formatCapacity,
  formatDateTime,
  formatRegistrationStatus,
  formatSignupStatus
} from '../../../shared/utils/format.js';

const filters = [
  { label: '报名中', value: 'signup_open' },
  { label: '即将开始', value: 'upcoming' },
  { label: '已结束', value: 'finished' }
];

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const activeFilter = ref('signup_open');
const activities = ref([]);
const errorMessage = ref('');
let latestRequestId = 0;

async function loadActivities() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';

  try {
    const response = await memberApi.getActivities({
      page: 1,
      pageSize: 10,
      status: activeFilter.value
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
</style>
