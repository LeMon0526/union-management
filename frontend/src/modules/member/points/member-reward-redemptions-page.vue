<template>
  <MobilePage
    eyebrow="Member Rewards"
    subtitle="查看当前兑换申请和处理状态。"
    title="兑换记录"
  >
    <div
      class="redemption-filters"
      aria-label="兑换记录筛选"
    >
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['redemption-filter', { 'is-active': filter.value === activeStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="errorMessage"
      class="redemption-error"
    >
      {{ errorMessage }}
    </p>
    <div
      v-else-if="loading"
      class="redemption-loading"
    >
      正在加载兑换记录...
    </div>
    <div
      v-else-if="!items.length"
      class="redemption-empty"
    >
      暂无兑换记录。
    </div>

    <article
      v-for="item in items"
      :key="item.redemptionId"
      class="redemption-card"
      @click="goToDetail(item.redemptionId)"
    >
      <p class="redemption-card__name">
        {{ item.rewardName }}
      </p>
      <p class="redemption-card__meta">
        {{ item.pointsCost }} 积分
      </p>
      <p class="redemption-card__status">
        {{ formatRewardRedemptionStatus(item.status, item.statusText) }}
      </p>
    </article>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { useRouter } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session as defaultSession } from '../../../shared/stores/session.js';
import { formatRewardRedemptionStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  session: {
    type: Object,
    default: null
  }
});

const filters = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'pending' },
  { label: '待发货', value: 'approved' },
  { label: '已发货', value: 'shipped' },
  { label: '已驳回', value: 'rejected' }
];

const activeSession = computed(() => props.session ?? defaultSession);
const router = useRouter();
const memberApi = createMemberApi({
  getUserId: () => activeSession.value.selectedUserId.value
});
const activeStatus = ref('');
const items = ref([]);
const errorMessage = ref('');
const loading = ref(true);
let latestRequestId = 0;
let unsubscribeSession = null;

async function loadRedemptions() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';
  loading.value = true;

  try {
    const response = await memberApi.getRewardRedemptions({
      page: 1,
      pageSize: 10,
      status: activeStatus.value || undefined
    });

    if (requestId !== latestRequestId) {
      return;
    }

    items.value = response?.items ?? [];
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }

    errorMessage.value = error.message;
    items.value = [];
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false;
    }
  }
}

async function handleStatusChange(value) {
  if (value === activeStatus.value) {
    return;
  }

  activeStatus.value = value;
  await loadRedemptions();
}

function goToDetail(redemptionId) {
  router.push(`/reward-redemptions/${redemptionId}`);
}

onMounted(loadRedemptions);
onMounted(() => {
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadRedemptions();
  });
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.redemption-filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.redemption-filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.redemption-filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.redemption-error,
.redemption-loading,
.redemption-empty {
  color: #64748b;
}

.redemption-error {
  margin: 0;
  color: #b91c1c;
}

.redemption-card {
  display: grid;
  gap: 0.55rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  color: inherit;
}

.redemption-card__name,
.redemption-card__meta,
.redemption-card__status {
  margin: 0;
}

.redemption-card__name {
  color: #0f172a;
  font-size: 1.05rem;
  font-weight: 700;
}

.redemption-card__meta,
.redemption-card__status {
  color: #64748b;
  font-size: 0.92rem;
}

.redemption-card__status {
  color: #0f172a;
  font-weight: 700;
}
</style>
