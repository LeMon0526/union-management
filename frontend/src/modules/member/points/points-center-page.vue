<template>
  <MobilePage
    eyebrow="Member Points"
    title="积分中心"
    subtitle="查看当前可用积分和积分流水。"
  >
    <section class="points-hero">
      <p class="points-hero__label">
        当前可用积分
      </p>
      <p class="points-hero__value">
        {{ account.availablePoints }}
      </p>
      <p class="points-hero__meta">
        已赚取 {{ account.earnedPoints }} · 已消费 {{ account.spentPoints }} · 冻结 {{ account.frozenPoints }} · 冲减 {{ account.reversedPoints }}
      </p>
    </section>

    <section
      class="points-stats"
      aria-label="积分明细"
    >
      <div
        v-for="item in statItems"
        :key="item.label"
        class="points-stat"
      >
        <p class="points-stat__label">
          {{ item.label }}
        </p>
        <p class="points-stat__value">
          {{ item.value }}
        </p>
      </div>
    </section>

    <section
      class="points-actions"
      aria-label="积分兑换入口"
    >
      <button
        class="points-action points-action--secondary"
        type="button"
        @click="router.push('/points/ledger')"
      >
        全部明细
      </button>
      <button
        class="points-action"
        type="button"
        @click="router.push('/rewards')"
      >
        浏览奖品
      </button>
      <button
        class="points-action points-action--secondary"
        type="button"
        @click="router.push('/reward-redemptions')"
      >
        兑换记录
      </button>
    </section>

    <section class="points-ledger">
      <div
        class="points-ledger__filters"
        aria-label="积分流水筛选"
      >
        <button
          v-for="filter in ledgerFilters"
          :key="filter.value || 'all'"
          :class="['points-ledger__filter', { 'is-active': filter.value === activeLedgerType }]"
          type="button"
          @click="handleLedgerTypeChange(filter.value)"
        >
          {{ filter.label }}
        </button>
      </div>

      <p
        v-if="errorMessage"
        class="points-ledger__error"
      >
        {{ errorMessage }}
      </p>

      <div
        v-else-if="!ledgerItems.length"
        class="points-ledger__empty"
      >
        暂无积分流水。
      </div>

      <article
        v-for="item in ledgerItems"
        :key="item.id"
        class="points-ledger__item"
      >
        <div>
          <p class="points-ledger__remark">
            {{ item.remark }}
          </p>
          <p class="points-ledger__type">
            {{ formatLedgerType(item.bizType) }}
          </p>
        </div>
        <p :class="['points-ledger__delta', item.pointsDelta < 0 ? 'is-negative' : 'is-positive']">
          {{ formatPointsDelta(item.pointsDelta) }}
        </p>
      </article>
    </section>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { useRouter } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session as defaultSession } from '../../../shared/stores/session.js';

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
const router = useRouter();

const memberApi = createMemberApi({
  getUserId: () => activeSession.value.selectedUserId.value
});

function createEmptyAccount() {
  return {
    availablePoints: 0,
    earnedPoints: 0,
    frozenPoints: 0,
    reversedPoints: 0,
    spentPoints: 0
  };
}

const account = ref(createEmptyAccount());
const ledgerItems = ref([]);
const errorMessage = ref('');
const activeLedgerType = ref('');
let unsubscribeSession = null;
let latestRequestId = 0;

const statItems = computed(() => [
  { label: '可用积分', value: account.value.availablePoints },
  { label: '已赚取', value: account.value.earnedPoints },
  { label: '已消费', value: account.value.spentPoints },
  { label: '冻结积分', value: account.value.frozenPoints },
  { label: '冲减积分', value: account.value.reversedPoints }
]);

function formatPointsDelta(value) {
  return value > 0 ? `+${value}` : String(value);
}

function formatLedgerType(value) {
  const labels = {
    activity_feedback_grant: '活动反馈奖励',
    activity_feedback_reversal: '活动反馈冲减',
    activity_register: '活动报名',
    activity_signin: '活动签到'
  };

  return labels[value] ?? value ?? '未知类型';
}

async function loadPoints() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';

  try {
    const [accountResponse, ledgerResponse] = await Promise.all([
      memberApi.getPointsAccount(),
      memberApi.getPointsLedger({
        bizType: activeLedgerType.value || undefined,
        page: 1,
        pageSize: 10
      })
    ]);

    if (requestId !== latestRequestId) {
      return;
    }

    account.value = {
      availablePoints: accountResponse?.availablePoints ?? 0,
      earnedPoints: accountResponse?.earnedPoints ?? 0,
      frozenPoints: accountResponse?.frozenPoints ?? 0,
      reversedPoints: accountResponse?.reversedPoints ?? 0,
      spentPoints: accountResponse?.spentPoints ?? 0
    };
    ledgerItems.value = ledgerResponse?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    account.value = createEmptyAccount();
    ledgerItems.value = [];
  }
}

async function handleLedgerTypeChange(value) {
  if (value === activeLedgerType.value) {
    return;
  }

  activeLedgerType.value = value;
  await loadPoints();
}

onMounted(() => {
  void loadPoints();
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadPoints();
  });
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.points-hero {
  display: grid;
  gap: 0.25rem;
  padding: 1.1rem;
  border-radius: 1.25rem;
  background: linear-gradient(135deg, #0f172a, #1d4ed8);
  color: #ffffff;
}

.points-hero__label,
.points-hero__meta,
.points-stat__label,
.points-ledger__type {
  margin: 0;
}

.points-hero__label {
  opacity: 0.8;
  font-size: 0.9rem;
}

.points-hero__value {
  margin: 0;
  font-size: 2.4rem;
  font-weight: 800;
  line-height: 1;
}

.points-hero__meta {
  font-size: 0.92rem;
  line-height: 1.6;
  opacity: 0.9;
}

.points-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.points-stat {
  padding: 0.9rem 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
}

.points-stat__label {
  color: #64748b;
  font-size: 0.84rem;
}

.points-stat__value {
  margin: 0.35rem 0 0;
  color: #0f172a;
  font-size: 1.25rem;
  font-weight: 800;
}

.points-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.points-action {
  border: 0;
  border-radius: 1rem;
  background: #0f172a;
  color: #ffffff;
  font: inherit;
  font-weight: 700;
  padding: 0.9rem 1rem;
}

.points-action--secondary {
  background: #e2e8f0;
  color: #0f172a;
}

.points-ledger {
  display: grid;
  gap: 0.75rem;
}

.points-ledger__filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.points-ledger__filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
  white-space: nowrap;
}

.points-ledger__filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.points-ledger__error {
  margin: 0;
  color: #b91c1c;
}

.points-ledger__empty {
  color: #64748b;
}

.points-ledger__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
}

.points-ledger__remark {
  margin: 0;
  color: #0f172a;
  font-weight: 700;
}

.points-ledger__type {
  margin-top: 0.25rem;
  color: #64748b;
  font-size: 0.9rem;
}

.points-ledger__delta {
  margin: 0;
  font-weight: 800;
}

.points-ledger__delta.is-negative {
  color: #b91c1c;
}

.points-ledger__delta.is-positive {
  color: #15803d;
}
</style>
