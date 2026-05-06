<template>
  <MobilePage
    eyebrow="Admin Rewards"
    subtitle="查看并处理积分兑换申请。"
    title="兑换管理"
  >
    <div
      class="admin-redemptions-page__filters"
      aria-label="兑换状态筛选"
    >
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['admin-redemptions-page__filter', { 'is-active': filter.value === selectedStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="loading"
      class="admin-redemptions-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-redemptions-page__error"
    >
      {{ errorMessage }}
    </p>

    <p
      v-else-if="!redemptions.length"
      class="admin-redemptions-page__empty"
    >
      暂无兑换申请。
    </p>

    <RouterLink
      v-for="item in redemptions"
      v-else
      :key="item.redemptionId"
      :to="`/admin/reward-redemptions/${item.redemptionId}`"
      class="admin-redemptions-card"
    >
      <h2 class="admin-redemptions-card__title">
        {{ item.rewardName }}
      </h2>
      <p class="admin-redemptions-card__meta">
        兑换单号：{{ item.redeemNo }}
      </p>
      <p class="admin-redemptions-card__meta">
        申请人：{{ item.userName }}
      </p>
      <p class="admin-redemptions-card__meta">
        积分消耗：{{ item.pointsCost }}
      </p>
      <p class="admin-redemptions-card__status">
        {{ formatRewardRedemptionStatus(item.status, item.statusText) }}
      </p>
      <p class="admin-redemptions-card__meta">
        申请时间：{{ formatDateTime(item.appliedAt) }}
      </p>
    </RouterLink>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import { RouterLink } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatRewardRedemptionStatus } from '../../../shared/utils/format.js';

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const filters = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'pending' },
  { label: '待发货', value: 'approved' },
  { label: '已发货', value: 'shipped' },
  { label: '已完成', value: 'completed' },
  { label: '已驳回', value: 'rejected' }
];

const redemptions = ref([]);
const errorMessage = ref('');
const loading = ref(true);
const selectedStatus = ref('');
let latestRequestId = 0;

async function loadRedemptions() {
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

    const response = await adminApi.getRewardRedemptions(query);

    if (requestId !== latestRequestId) {
      return;
    }

    redemptions.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    redemptions.value = [];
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
  await loadRedemptions();
}

onMounted(loadRedemptions);
</script>

<style scoped>
.admin-redemptions-page__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.admin-redemptions-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.admin-redemptions-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.admin-redemptions-page__loading,
.admin-redemptions-page__error,
.admin-redemptions-page__empty {
  margin: 0;
}

.admin-redemptions-page__loading,
.admin-redemptions-page__empty {
  color: #64748b;
}

.admin-redemptions-page__error {
  color: #b91c1c;
}

.admin-redemptions-card {
  display: grid;
  gap: 0.45rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  color: inherit;
  text-decoration: none;
}

.admin-redemptions-card__title,
.admin-redemptions-card__meta,
.admin-redemptions-card__status {
  margin: 0;
}

.admin-redemptions-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.admin-redemptions-card__meta {
  color: #64748b;
}

.admin-redemptions-card__status {
  color: #0f172a;
  font-weight: 700;
}
</style>
