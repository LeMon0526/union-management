<template>
  <MobilePage
    eyebrow="Member Rewards"
    :title="detail?.reward?.name ?? '兑换详情'"
    subtitle="查看兑换申请详情与物流进度。"
  >
    <p
      v-if="errorMessage"
      class="redemption-detail__error"
    >
      {{ errorMessage }}
    </p>
    <div
      v-else-if="loading"
      class="redemption-detail__loading"
    >
      正在加载兑换详情...
    </div>
    <div
      v-else-if="!detail"
      class="redemption-detail__empty"
    >
      未找到兑换记录。
    </div>

    <template v-else>
      <section class="redemption-detail__panel">
        <p class="redemption-detail__row">
          <span>兑换单号</span>
          <strong>{{ detail.redeemNo }}</strong>
        </p>
        <p class="redemption-detail__row">
          <span>状态</span>
          <strong>{{ formatRewardRedemptionStatus(detail.status, detail.statusText) }}</strong>
        </p>
        <p class="redemption-detail__row">
          <span>积分消耗</span>
          <strong>{{ detail.pointsCost }}</strong>
        </p>
        <p
          v-if="detail.rejectionReason"
          class="redemption-detail__reason"
        >
          {{ detail.rejectionReason }}
        </p>
      </section>

      <section class="redemption-detail__panel">
        <h2 class="redemption-detail__section-title">
          收货信息
        </h2>
        <p class="redemption-detail__text">
          {{ detail.receiver?.name || '未填写' }}
        </p>
        <p class="redemption-detail__text">
          {{ detail.receiver?.mobile || '未填写' }}
        </p>
        <p class="redemption-detail__text">
          {{ receiverAddress }}
        </p>
      </section>

      <section class="redemption-detail__panel">
        <h2 class="redemption-detail__section-title">
          物流信息
        </h2>
        <p
          v-if="!detail.shipping"
          class="redemption-detail__text"
        >
          暂无物流信息
        </p>
        <template v-else>
          <p class="redemption-detail__text">
            {{ detail.shipping.company }}
          </p>
          <p class="redemption-detail__text">
            {{ detail.shipping.trackingNo }}
          </p>
        </template>
      </section>

      <section class="redemption-detail__panel">
        <h2 class="redemption-detail__section-title">
          处理日志
        </h2>
        <p
          v-if="!detail.logs?.length"
          class="redemption-detail__text"
        >
          暂无处理日志
        </p>
        <article
          v-for="item in detail.logs ?? []"
          :key="item.id"
          class="redemption-detail__log"
        >
          <p class="redemption-detail__text">
            {{ item.message }}
          </p>
          <p class="redemption-detail__log-time">
            {{ item.createdAt }}
          </p>
        </article>
      </section>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session as defaultSession } from '../../../shared/stores/session.js';
import { formatRewardRedemptionStatus } from '../../../shared/utils/format.js';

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
const redemptionId = computed(() => props.route?.params?.id);
const detail = ref(null);
const loading = ref(true);
const errorMessage = ref('');
let latestRequestId = 0;
let unsubscribeSession = null;

const receiverAddress = computed(() => {
  const receiver = detail.value?.receiver;

  if (!receiver) {
    return '未填写';
  }

  return `${receiver.province || ''}${receiver.city || ''}${receiver.district || ''}${receiver.address || ''}` || '未填写';
});

async function loadDetail(targetRedemptionId = redemptionId.value) {
  if (!targetRedemptionId) {
    detail.value = null;
    loading.value = false;
    return;
  }

  const requestId = ++latestRequestId;
  errorMessage.value = '';
  loading.value = true;

  try {
    const nextDetail = await memberApi.getRewardRedemptionDetail(targetRedemptionId);

    if (requestId !== latestRequestId || redemptionId.value !== targetRedemptionId) {
      return;
    }

    detail.value = nextDetail;
  } catch (error) {
    if (requestId !== latestRequestId || redemptionId.value !== targetRedemptionId) {
      return;
    }

    errorMessage.value = error.message;
    detail.value = null;
  } finally {
    if (requestId === latestRequestId && redemptionId.value === targetRedemptionId) {
      loading.value = false;
    }
  }
}

onMounted(loadDetail);
onMounted(() => {
  unsubscribeSession = activeSession.value.subscribe(() => {
    void loadDetail();
  });
});

watch(redemptionId, (nextRedemptionId, previousRedemptionId) => {
  if (nextRedemptionId && nextRedemptionId !== previousRedemptionId) {
    detail.value = null;
    loading.value = true;
    void loadDetail(nextRedemptionId);
  }
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.redemption-detail__error {
  margin: 0;
  color: #b91c1c;
}

.redemption-detail__loading,
.redemption-detail__empty {
  color: #64748b;
}

.redemption-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.redemption-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 0;
  color: #0f172a;
}

.redemption-detail__row strong,
.redemption-detail__section-title {
  color: #0f172a;
}

.redemption-detail__text,
.redemption-detail__reason,
.redemption-detail__log-time {
  margin: 0;
}

.redemption-detail__text,
.redemption-detail__reason,
.redemption-detail__loading,
.redemption-detail__empty {
  color: #475569;
  line-height: 1.6;
}

.redemption-detail__reason {
  color: #b91c1c;
}

.redemption-detail__log {
  display: grid;
  gap: 0.25rem;
}

.redemption-detail__log-time {
  color: #64748b;
  font-size: 0.9rem;
}
</style>
