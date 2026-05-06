<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="查看积分流水与当前账本变化。"
    title="积分流水"
  >
    <form
      class="admin-points-ledger-page__filters"
      data-testid="ledger-filter-form"
      @submit.prevent="handleSubmit"
    >
      <label class="admin-points-ledger-page__field">
        <span>用户 ID</span>
        <input
          v-model="filters.userId"
          data-testid="ledger-filter-user-id"
          inputmode="numeric"
          type="text"
        >
      </label>

      <label class="admin-points-ledger-page__field">
        <span>开始日期</span>
        <input
          v-model="filters.dateFrom"
          data-testid="ledger-filter-date-from"
          type="date"
        >
      </label>

      <label class="admin-points-ledger-page__field">
        <span>结束日期</span>
        <input
          v-model="filters.dateTo"
          data-testid="ledger-filter-date-to"
          type="date"
        >
      </label>

      <label class="admin-points-ledger-page__field">
        <span>业务类型</span>
        <select
          v-model="filters.bizType"
          data-testid="ledger-filter-biz-type"
        >
          <option value="">
            全部
          </option>
          <option
            v-for="option in pointsBizTypeOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>

      <button
        class="admin-points-ledger-page__submit"
        type="submit"
      >
        查询
      </button>
    </form>

    <p
      v-if="loading"
      class="admin-points-ledger-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-points-ledger-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!ledgerItems.length"
      description="当前没有积分流水。"
      title="暂无积分流水"
    />

    <section
      v-for="item in ledgerItems"
      v-else
      :key="`${item.bizId}-${item.createdAt}`"
      class="admin-points-ledger-card"
    >
      <div class="admin-points-ledger-card__header">
        <div>
          <h2 class="admin-points-ledger-card__title">
            {{ item.userName || '--' }} · {{ item.userId ?? '--' }}
          </h2>
          <p class="admin-points-ledger-card__type">
            {{ formatPointsBizType(item.bizType) }}
          </p>
        </div>

        <p
          :class="['admin-points-ledger-card__delta', resolveDeltaTone(item.pointsDelta)]"
          data-testid="ledger-points-delta"
        >
          {{ formatPointsDelta(item.pointsDelta) }}
        </p>
      </div>

      <p class="admin-points-ledger-card__meta">
        账本余额：{{ item.balanceAfter ?? '--' }}
      </p>
      <p class="admin-points-ledger-card__meta">
        备注：{{ item.remark || '--' }}
      </p>
      <p class="admin-points-ledger-card__meta">
        活动 ID：{{ item.activityId ?? '--' }}
      </p>
      <p class="admin-points-ledger-card__meta">
        时间：{{ formatDateTime(item.createdAt) || item.createdAt || '--' }}
      </p>
    </section>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import {
  formatDateTime,
  formatPointsBizType,
  formatPointsDelta,
  pointsBizTypeOptions
} from '../../../shared/utils/format.js';

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const filters = ref({
  bizType: '',
  dateFrom: '',
  dateTo: '',
  userId: ''
});
const errorMessage = ref('');
const ledgerItems = ref([]);
const loading = ref(true);

async function loadLedger() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const query = {};

    if (filters.value.bizType) {
      query.bizType = filters.value.bizType;
    }

    if (filters.value.dateFrom) {
      query.dateFrom = filters.value.dateFrom;
    }

    if (filters.value.dateTo) {
      query.dateTo = filters.value.dateTo;
    }

    query.page = 1;
    query.pageSize = 10;

    if (filters.value.userId.trim()) {
      query.userId = filters.value.userId.trim();
    }

    const response = await adminApi.getPointsLedger(query);
    ledgerItems.value = response?.items ?? [];
  } catch (error) {
    errorMessage.value = error.message;
    ledgerItems.value = [];
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  await loadLedger();
}

function resolveDeltaTone(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue === 0) {
    return '';
  }

  return numericValue < 0 ? 'is-negative' : 'is-positive';
}

onMounted(loadLedger);
</script>

<style scoped>
.admin-points-ledger-page__filters,
.admin-points-ledger-page__field {
  display: grid;
}

.admin-points-ledger-page__filters {
  gap: 0.75rem;
}

.admin-points-ledger-page__field {
  gap: 0.35rem;
  color: #334155;
  font-size: 0.92rem;
}

.admin-points-ledger-page__field input,
.admin-points-ledger-page__field select {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.65rem 0.8rem;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
}

.admin-points-ledger-page__submit {
  border: 0;
  border-radius: 999px;
  padding: 0.75rem 1rem;
  background: #0f172a;
  color: #ffffff;
  font: inherit;
  font-weight: 700;
}

.admin-points-ledger-page__loading,
.admin-points-ledger-page__error {
  margin: 0;
}

.admin-points-ledger-page__loading {
  color: #64748b;
}

.admin-points-ledger-page__error {
  color: #b91c1c;
}

.admin-points-ledger-card {
  display: grid;
  gap: 0.45rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-points-ledger-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-points-ledger-card__title,
.admin-points-ledger-card__type,
.admin-points-ledger-card__delta,
.admin-points-ledger-card__meta {
  margin: 0;
}

.admin-points-ledger-card__title,
.admin-points-ledger-card__delta {
  color: #0f172a;
}

.admin-points-ledger-card__title {
  font-size: 1rem;
}

.admin-points-ledger-card__type,
.admin-points-ledger-card__meta {
  color: #64748b;
}

.admin-points-ledger-card__delta {
  font-weight: 700;
}

.admin-points-ledger-card__delta.is-positive {
  color: #15803d;
}

.admin-points-ledger-card__delta.is-negative {
  color: #b91c1c;
}
</style>
