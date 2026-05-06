<template>
  <MobilePage
    eyebrow="Member Rewards"
    :subtitle="reward?.description ?? '查看奖品信息与兑换限制。'"
    :title="reward?.name ?? '奖品详情'"
  >
    <p
      v-if="errorMessage"
      class="reward-detail__error"
    >
      {{ errorMessage }}
    </p>
    <div
      v-else-if="loading"
      class="reward-detail__loading"
    >
      正在加载奖品信息...
    </div>
    <div
      v-else-if="!reward"
      class="reward-detail__empty"
    >
      未找到奖品信息。
    </div>

    <template v-else>
      <section class="reward-detail__panel">
        <div class="reward-detail__row">
          <span>兑换积分</span>
          <strong>{{ reward.pointsCost }} 积分</strong>
        </div>
        <div class="reward-detail__row">
          <span>库存</span>
          <strong>{{ reward.availableStock }}</strong>
        </div>
        <p class="reward-detail__description">
          {{ reward.description || '暂无奖品说明。' }}
        </p>
      </section>

      <section class="reward-detail__panel">
        <h2 class="reward-detail__section-title">
          奖品图集
        </h2>
        <p
          v-if="!reward.media?.length"
          class="reward-detail__empty-text"
        >
          暂无图集
        </p>
        <a
          v-for="item in reward.media ?? []"
          :key="item.fileId ?? item.url"
          :href="item.url"
          rel="noreferrer"
          target="_blank"
        >
          {{ item.url }}
        </a>
      </section>

      <p
        v-if="!reward.canRedeem"
        class="reward-detail__disabled"
      >
        {{ reward.redeemDisabledReason || '当前不可兑换' }}
      </p>
      <button
        v-else
        class="reward-detail__primary"
        type="button"
        @click="handleRedeem"
      >
        立即兑换
      </button>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { useRouter } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session as defaultSession } from '../../../shared/stores/session.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  },
  session: {
    type: Object,
    default: null
  }
});

const activeSession = computed(() => props.session ?? defaultSession);
const memberApi = createMemberApi({
  getUserId: () => activeSession.value.selectedUserId.value
});

const router = useRouter();
const reward = ref(null);
const errorMessage = ref('');
const loading = ref(true);
const rewardId = computed(() => props.route?.params?.rewardId);
let latestRequestId = 0;
let unsubscribeSession = null;

async function loadReward(targetRewardId = rewardId.value) {
  if (!targetRewardId) {
    reward.value = null;
    loading.value = false;
    return;
  }

  const requestId = ++latestRequestId;
  errorMessage.value = '';
  loading.value = true;

  try {
    const nextReward = await memberApi.getRewardDetail(targetRewardId);

    if (requestId !== latestRequestId || rewardId.value !== targetRewardId) {
      return;
    }

    reward.value = nextReward;
  } catch (error) {
    if (requestId !== latestRequestId || rewardId.value !== targetRewardId) {
      return;
    }

    errorMessage.value = error.message;
    reward.value = null;
  } finally {
    if (requestId === latestRequestId && rewardId.value === targetRewardId) {
      loading.value = false;
    }
  }
}

function handleRedeem() {
  if (!reward.value?.rewardId) {
    return;
  }

  router.push(`/rewards/${reward.value.rewardId}/redeem`);
}

onMounted(loadReward);
onMounted(() => {
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadReward();
  });
});

watch(rewardId, (nextRewardId, previousRewardId) => {
  if (nextRewardId && nextRewardId !== previousRewardId) {
    reward.value = null;
    loading.value = true;
    void loadReward(nextRewardId);
  }
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.reward-detail__error {
  margin: 0;
  color: #b91c1c;
}

.reward-detail__empty,
.reward-detail__empty-text,
.reward-detail__disabled {
  color: #64748b;
}

.reward-detail__loading {
  color: #64748b;
}

.reward-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.reward-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.reward-detail__row strong,
.reward-detail__section-title {
  color: #0f172a;
}

.reward-detail__row span,
.reward-detail__description,
.reward-detail__empty-text,
.reward-detail__disabled {
  margin: 0;
}

.reward-detail__description {
  color: #475569;
  line-height: 1.6;
}

.reward-detail__primary {
  border: 0;
  border-radius: 0.9rem;
  background: #0f172a;
  color: #ffffff;
  padding: 0.85rem 1rem;
  font: inherit;
  font-weight: 700;
}
</style>
