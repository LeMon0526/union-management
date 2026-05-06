<template>
  <MobilePage
    eyebrow="Admin Activities"
    title="活动管理"
    subtitle="这里可以查看和管理所有活动。"
  >
    <RouterLink
      class="admin-activities-page__create-link"
      to="/admin/activities/create"
    >
      新建活动
    </RouterLink>

    <div
      class="admin-activities-page__filters"
      aria-label="活动筛选"
    >
      <div
        class="admin-activities-page__filter-group"
        aria-label="活动状态"
      >
        <button
          v-for="filter in statusFilters"
          :key="filter.value"
          :class="['admin-activities-page__filter', { 'is-active': filter.value === selectedStatus }]"
          type="button"
          @click="handleStatusChange(filter.value)"
        >
          {{ filter.label }}
        </button>
      </div>

      <div
        class="admin-activities-page__filter-group"
        aria-label="报名状态"
      >
        <button
          v-for="filter in signupStatusFilters"
          :key="filter.value"
          :class="['admin-activities-page__filter', { 'is-active': filter.value === selectedSignupStatus }]"
          type="button"
          @click="handleSignupStatusChange(filter.value)"
        >
          {{ filter.label }}
        </button>
      </div>
    </div>

    <p
      v-if="loading"
      class="admin-activities-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-activities-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!activities.length"
      description="当前没有活动数据。"
      title="暂无活动"
    />

    <section
      v-for="item in activities"
      v-else
      :key="item.activityId"
      class="admin-activity-card"
    >
      <div class="admin-activity-card__header">
        <h2 class="admin-activity-card__title">
          {{ item.title }}
        </h2>
        <StatusBadge :tone="resolveStatusTone(item.status)">
          {{ formatActivityStatus(item.status) }}
        </StatusBadge>
      </div>

      <p class="admin-activity-card__meta">
        {{ item.location }}
      </p>
      <p class="admin-activity-card__meta">
        {{ formatCapacity(item.registeredCount, item.capacity) }}
      </p>
      <p class="admin-activity-card__meta">
        活动状态：{{ formatActivityStatus(item.status) }}
      </p>
      <p class="admin-activity-card__meta">
        报名状态：{{ formatSignupStatus(item.signupStatus) }}
      </p>
      <div class="admin-activity-card__actions">
        <RouterLink
          class="admin-activity-card__link"
          :to="`/admin/activities/${item.activityId}/edit`"
        >
          编辑活动
        </RouterLink>
        <RouterLink
          class="admin-activity-card__link"
          :to="`/admin/activities/${item.activityId}/registrations`"
        >
          报名名单
        </RouterLink>
        <RouterLink
          class="admin-activity-card__link"
          :to="`/admin/activities/${item.activityId}/signins`"
        >
          签到记录
        </RouterLink>
        <RouterLink
          class="admin-activity-card__link"
          :to="`/admin/activities/${item.activityId}/feedbacks`"
        >
          反馈管理
        </RouterLink>
      </div>
    </section>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import { RouterLink } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import StatusBadge from '../../../shared/components/status-badge.vue';
import { session } from '../../../shared/stores/session.js';
import { formatCapacity, formatSignupStatus } from '../../../shared/utils/format.js';

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const statusFilters = [
  { label: '全部状态', value: '' },
  { label: '进行中', value: 'ongoing' },
  { label: '已结束', value: 'finished' }
];

const signupStatusFilters = [
  { label: '全部报名', value: '' },
  { label: '报名中', value: 'open' },
  { label: '报名关闭', value: 'closed' }
];

const activities = ref([]);
const errorMessage = ref('');
const loading = ref(true);
const selectedStatus = ref('');
const selectedSignupStatus = ref('');

async function loadActivities() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const query = {
      page: 1,
      pageSize: 10
    };

    if (selectedStatus.value) {
      query.status = selectedStatus.value;
    }

    if (selectedSignupStatus.value) {
      query.signupStatus = selectedSignupStatus.value;
    }

    const response = await adminApi.getActivities(query);

    activities.value = response?.items ?? [];
  } catch (error) {
    errorMessage.value = error.message;
    activities.value = [];
  } finally {
    loading.value = false;
  }
}

async function handleStatusChange(value) {
  if (value === selectedStatus.value) {
    return;
  }

  selectedStatus.value = value;
  await loadActivities();
}

async function handleSignupStatusChange(value) {
  if (value === selectedSignupStatus.value) {
    return;
  }

  selectedSignupStatus.value = value;
  await loadActivities();
}

function formatActivityStatus(value) {
  const labels = {
    finished: '已结束',
    ongoing: '进行中',
    upcoming: '未开始'
  };

  return labels[value] ?? value ?? '';
}

function resolveStatusTone(value) {
  if (value === 'finished') {
    return 'neutral';
  }

  if (value === 'ongoing') {
    return 'success';
  }

  return 'warning';
}

onMounted(loadActivities);
</script>

<style scoped>
.admin-activities-page__create-link {
  justify-self: start;
  border-radius: 999px;
  background: #0f172a;
  color: #ffffff;
  padding: 0.7rem 1rem;
  text-decoration: none;
}

.admin-activities-page__filters {
  display: grid;
  gap: 0.75rem;
}

.admin-activities-page__filter-group {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.admin-activities-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.admin-activities-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.admin-activities-page__loading,
.admin-activities-page__error {
  margin: 0;
}

.admin-activities-page__loading {
  color: #64748b;
}

.admin-activities-page__error {
  color: #b91c1c;
}

.admin-activity-card {
  display: grid;
  gap: 0.5rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-activity-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-activity-card__title,
.admin-activity-card__meta {
  margin: 0;
}

.admin-activity-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.admin-activity-card__meta {
  color: #64748b;
  font-size: 0.92rem;
}

.admin-activity-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.admin-activity-card__link {
  color: #1d4ed8;
  font-weight: 600;
  text-decoration: none;
}
</style>
