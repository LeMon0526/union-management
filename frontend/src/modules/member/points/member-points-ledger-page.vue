<template>
  <MobilePage
    eyebrow="Member Points"
    title="积分明细"
    subtitle="按业务类型查看积分流水。"
  >
    <section
      class="member-points-ledger-page__filters"
      aria-label="积分明细筛选"
    >
      <button
        v-for="filter in ledgerFilters"
        :key="filter.value || 'all'"
        :class="[
          'member-points-ledger-page__filter',
          { 'is-active': filter.value === activeLedgerType }
        ]"
        type="button"
        @click="handleLedgerTypeChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </section>

    <p
      v-if="errorMessage"
      class="member-points-ledger-page__error"
    >
      {{ errorMessage }}
    </p>

    <div
      v-else-if="!ledgerItems.length"
      class="member-points-ledger-page__empty"
    >
      暂无积分流水。
    </div>

    <article
      v-for="item in ledgerItems"
      v-else
      :key="item.id"
      class="member-points-ledger-page__item"
    >
      <div>
        <p class="member-points-ledger-page__remark">
          {{ item.remark }}
        </p>
        <p class="member-points-ledger-page__type">
          {{ formatPointsBizType(item.bizType) }}
        </p>
      </div>
      <p
        :class="[
          'member-points-ledger-page__delta',
          item.pointsDelta < 0 ? 'is-negative' : 'is-positive'
        ]"
      >
        {{ formatPointsDelta(item.pointsDelta) }}
      </p>
    </article>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session as defaultSession } from '../../../shared/stores/session.js';
import { formatPointsBizType, formatPointsDelta } from '../../../shared/utils/format.js';

const props = defineProps({
  session: {
    type: Object,
    default: null
  }
});

const ledgerFilters = [
  { label: '全部', value: '' },
  { label: '报名', value: 'activity_register' },
  { label: '签到', value: 'activity_signin' },
  { label: '奖励', value: 'activity_feedback_grant' },
  { label: '冲减', value: 'activity_feedback_reversal' }
];

const activeSession = computed(() => props.session ?? defaultSession);
const memberApi = createMemberApi({
  getUserId: () => activeSession.value.selectedUserId.value
});

const ledgerItems = ref([]);
const errorMessage = ref('');
const activeLedgerType = ref('');
let latestRequestId = 0;
let unsubscribeSession = null;

async function loadLedger() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';

  try {
    const response = await memberApi.getPointsLedger({
      bizType: activeLedgerType.value || undefined,
      page: 1,
      pageSize: 20
    });

    if (requestId !== latestRequestId) {
      return;
    }

    ledgerItems.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    ledgerItems.value = [];
  }
}

async function handleLedgerTypeChange(value) {
  if (value === activeLedgerType.value) {
    return;
  }

  activeLedgerType.value = value;
  await loadLedger();
}

onMounted(() => {
  void loadLedger();
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadLedger();
  });
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.member-points-ledger-page__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.member-points-ledger-page__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.member-points-ledger-page__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.member-points-ledger-page__error,
.member-points-ledger-page__empty,
.member-points-ledger-page__remark,
.member-points-ledger-page__type,
.member-points-ledger-page__delta {
  margin: 0;
}

.member-points-ledger-page__error {
  color: #b91c1c;
}

.member-points-ledger-page__empty,
.member-points-ledger-page__type {
  color: #64748b;
}

.member-points-ledger-page__item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.member-points-ledger-page__remark {
  color: #0f172a;
  font-weight: 600;
}

.member-points-ledger-page__delta.is-positive {
  color: #166534;
  font-weight: 700;
}

.member-points-ledger-page__delta.is-negative {
  color: #b91c1c;
  font-weight: 700;
}
</style>
