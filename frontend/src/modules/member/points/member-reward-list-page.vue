<template>
  <MobilePage
    eyebrow="Member Rewards"
    subtitle="浏览当前可兑换奖品和兑换状态。"
    title="奖品列表"
  >
    <div
      class="reward-filters"
      aria-label="奖品状态筛选"
    >
      <button
        v-for="filter in filters"
        :key="filter.value || 'all'"
        :class="['reward-filter', { 'is-active': filter.value === activeStatus }]"
        type="button"
        @click="handleStatusChange(filter.value)"
      >
        {{ filter.label }}
      </button>
    </div>

    <p
      v-if="errorMessage"
      class="reward-error"
    >
      {{ errorMessage }}
    </p>
    <div
      v-else-if="loading"
      class="reward-loading"
    >
      正在加载奖品...
    </div>
    <div
      v-else-if="!rewards.length"
      class="reward-empty"
    >
      暂无奖品。
    </div>

    <article
      v-for="item in rewards"
      :key="item.rewardId"
      class="reward-card"
      @click="goToDetail(item.rewardId)"
    >
      <p class="reward-card__name">
        {{ item.name }}
      </p>
      <p class="reward-card__meta">
        {{ item.pointsCost }} 积分 · 库存 {{ item.availableStock }}
      </p>
      <p class="reward-card__status">
        {{ formatRewardExchangeStatus(item.exchangeStatus, item.exchangeStatusText) }}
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
import { formatRewardExchangeStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  session: {
    type: Object,
    default: null
  }
});

const filters = [
  { label: '全部', value: '' },
  { label: '可兑换', value: 'exchangeable' },
  { label: '积分不足', value: 'insufficient_points' },
  { label: '未开始', value: 'not_started' },
  { label: '库存不足', value: 'out_of_stock' },
  { label: '已结束', value: 'ended' }
];

const activeSession = computed(() => props.session ?? defaultSession);
const router = useRouter();
const memberApi = createMemberApi({
  getUserId: () => activeSession.value.selectedUserId.value
});
const activeStatus = ref('exchangeable');
const rewards = ref([]);
const errorMessage = ref('');
const loading = ref(true);
let latestRequestId = 0;
let unsubscribeSession = null;

async function loadRewards() {
  const requestId = ++latestRequestId;
  errorMessage.value = '';
  loading.value = true;

  try {
    const response = await memberApi.getRewards({
      page: 1,
      pageSize: 10,
      status: activeStatus.value || undefined
    });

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
  if (value === activeStatus.value) {
    return;
  }

  activeStatus.value = value;
  await loadRewards();
}

function goToDetail(rewardId) {
  router.push(`/rewards/${rewardId}`);
}

onMounted(loadRewards);

onMounted(() => {
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadRewards();
  });
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.reward-filters {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.reward-filter {
  border: 0;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
  padding: 0.45rem 0.9rem;
  font: inherit;
}

.reward-filter.is-active {
  background: #0f172a;
  color: #ffffff;
}

.reward-error {
  margin: 0;
  color: #b91c1c;
}

.reward-empty {
  color: #64748b;
}

.reward-loading {
  color: #64748b;
}

.reward-card {
  display: grid;
  gap: 0.55rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  color: inherit;
}

.reward-card__name,
.reward-card__meta,
.reward-card__status {
  margin: 0;
}

.reward-card__name {
  color: #0f172a;
  font-size: 1.05rem;
  font-weight: 700;
}

.reward-card__meta,
.reward-card__status {
  color: #64748b;
  font-size: 0.92rem;
}

.reward-card__status {
  color: #0f172a;
  font-weight: 700;
}
</style>
