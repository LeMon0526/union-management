<template>
  <MobilePage
    eyebrow="Admin Rewards"
    subtitle="查看奖品库存与兑换开放状态。"
    title="奖品管理"
  >
    <RouterLink
      class="admin-rewards-page__create-link"
      to="/admin/rewards/create"
    >
      新建奖品
    </RouterLink>

    <div
      class="admin-rewards-page__filters"
      aria-label="奖品状态筛选"
    >
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['admin-rewards-page__filter', { 'is-active': filter.value === selectedStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="errorMessage"
      class="admin-rewards-page__error"
    >
      {{ errorMessage }}
    </p>
    <p
      v-else-if="loading"
      class="admin-rewards-page__loading"
    >
      加载中
    </p>
    <EmptyState
      v-else-if="!rewards.length"
      description="当前没有奖品数据。"
      title="暂无奖品"
    />

    <section
      v-for="item in rewards"
      v-else
      :key="item.rewardId"
      class="admin-reward-card"
    >
      <h2 class="admin-reward-card__title">
        {{ item.name }}
      </h2>
      <p class="admin-reward-card__meta">
        {{ item.pointsCost }} 积分
      </p>
      <p class="admin-reward-card__meta">
        总库存：{{ item.stock }}
      </p>
      <p class="admin-reward-card__meta">
        占用库存：{{ item.reservedStock }}
      </p>
      <p class="admin-reward-card__meta">
        可用库存：{{ item.availableStock }}
      </p>
      <p class="admin-reward-card__status">
        {{ formatAdminRewardStatus(item.status, item.statusText) }}
      </p>
      <p class="admin-reward-card__meta">
        兑换时间：{{ formatDateTime(item.exchangeStartAt) }} - {{ formatDateTime(item.exchangeEndAt) }}
      </p>
      <RouterLink
        class="admin-reward-card__link"
        :to="`/admin/rewards/${item.rewardId}/edit`"
      >
        编辑奖品
      </RouterLink>
    </section>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import { RouterLink } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatAdminRewardStatus, formatDateTime } from '../../../shared/utils/format.js';

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const filters = [
  { label: '全部', value: '' },
  { label: '上架中', value: 'enabled' },
  { label: '已下架', value: 'disabled' }
];

const rewards = ref([]);
const errorMessage = ref('');
const loading = ref(true);
const selectedStatus = ref('');
let latestRequestId = 0;

async function loadRewards() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';
  loading.value = true;

  try {
    const query = {
      page: 1,
      pageSize: 10
    };

    if (selectedStatus.value) {
      query.status = selectedStatus.value;
    }

    const response = await adminApi.getRewards(query);

    if (requestId !== latestRequestId) {
      return;
    }

    rewards.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    rewards.value = [];
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false;
    }
  }
}

async function handleStatusChange(value) {
  if (value === selectedStatus.value) {
    return;
  }

  selectedStatus.value = value;
  await loadRewards();
}

onMounted(loadRewards);
</script>

<style scoped>
.admin-rewards-page__create-link {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #0f172a;
  color: #ffffff;
  padding: 0.65rem 1rem;
  text-decoration: none;
}

.admin-rewards-page__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.admin-rewards-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.admin-rewards-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.admin-rewards-page__loading,
.admin-rewards-page__error,
.admin-rewards-page__empty {
  margin: 0;
}

.admin-rewards-page__loading,
.admin-rewards-page__empty {
  color: #64748b;
}

.admin-rewards-page__error {
  color: #b91c1c;
}

.admin-reward-card {
  display: grid;
  gap: 0.5rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-reward-card__title,
.admin-reward-card__meta,
.admin-reward-card__status {
  margin: 0;
}

.admin-reward-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.admin-reward-card__meta {
  color: #64748b;
}

.admin-reward-card__status {
  color: #0f172a;
  font-weight: 700;
}

.admin-reward-card__link {
  color: #1d4ed8;
  font-weight: 600;
  text-decoration: none;
}
</style>
