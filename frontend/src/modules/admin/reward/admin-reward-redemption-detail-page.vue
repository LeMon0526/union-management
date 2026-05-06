<template>
  <MobilePage
    eyebrow="Admin Rewards"
    :subtitle="detail?.redeemNo ? `兑换单号：${detail.redeemNo}` : '查看兑换申请详情并处理审核、发货。'"
    :title="detail?.reward?.name ?? '兑换详情'"
  >
    <p
      v-if="errorMessage"
      class="admin-redemption-detail__error"
    >
      {{ errorMessage }}
    </p>
    <p
      v-else-if="loading"
      class="admin-redemption-detail__loading"
    >
      加载中
    </p>
    <p
      v-else-if="!detail"
      class="admin-redemption-detail__empty"
    >
      未找到兑换记录。
    </p>

    <template v-else>
      <section class="admin-redemption-detail__panel">
        <p class="admin-redemption-detail__row">
          <span>兑换状态</span>
          <strong>{{ formatRewardRedemptionStatus(detail.status) }}</strong>
        </p>
        <p class="admin-redemption-detail__row">
          <span>兑换单号</span>
          <strong>{{ detail.redeemNo || '--' }}</strong>
        </p>
        <p class="admin-redemption-detail__row">
          <span>消耗积分</span>
          <strong>{{ detail.pointsSpendRecord?.points ?? '--' }}</strong>
        </p>
        <p
          v-if="detail.rejectReason"
          class="admin-redemption-detail__reason"
        >
          驳回原因：{{ detail.rejectReason }}
        </p>
      </section>

      <section class="admin-redemption-detail__panel">
        <h2 class="admin-redemption-detail__section-title">
          申请会员
        </h2>
        <p class="admin-redemption-detail__text">
          {{ detail.member?.name || '未知会员' }}
        </p>
        <p class="admin-redemption-detail__text">
          {{ detail.member?.departmentName || '未填写部门' }}
        </p>
      </section>

      <section class="admin-redemption-detail__panel">
        <h2 class="admin-redemption-detail__section-title">
          奖品信息
        </h2>
        <p class="admin-redemption-detail__text">
          {{ detail.reward?.name || '未关联奖品' }}
        </p>
        <p class="admin-redemption-detail__text">
          {{ detail.reward?.description || '暂无奖品说明' }}
        </p>
        <img
          v-if="detail.reward?.coverUrl"
          :src="detail.reward.coverUrl"
          :alt="detail.reward?.name || '奖品封面'"
          class="admin-redemption-detail__cover"
        >
      </section>

      <section class="admin-redemption-detail__panel">
        <h2 class="admin-redemption-detail__section-title">
          收货信息
        </h2>
        <p class="admin-redemption-detail__text">
          {{ detail.receiver?.name || '未填写' }}
        </p>
        <p class="admin-redemption-detail__text">
          {{ detail.receiver?.mobile || '未填写' }}
        </p>
        <p class="admin-redemption-detail__text">
          {{ receiverAddress }}
        </p>
      </section>

      <section class="admin-redemption-detail__panel">
        <h2 class="admin-redemption-detail__section-title">
          物流信息
        </h2>
        <p
          v-if="!detail.shipping"
          class="admin-redemption-detail__text"
        >
          暂无物流信息
        </p>
        <template v-else>
          <p class="admin-redemption-detail__text">
            {{ detail.shipping.company || '--' }}
          </p>
          <p class="admin-redemption-detail__text">
            {{ detail.shipping.trackingNo || '--' }}
          </p>
          <p class="admin-redemption-detail__text">
            发货时间：{{ formatDateTime(detail.shipping.shippedAt) || '--' }}
          </p>
          <p
            v-if="detail.shipping.confirmedAt"
            class="admin-redemption-detail__text"
          >
            签收时间：{{ formatDateTime(detail.shipping.confirmedAt) }}
          </p>
        </template>
      </section>

      <section
        v-if="detail.status === 'pending'"
        class="admin-redemption-detail__panel"
      >
        <h2 class="admin-redemption-detail__section-title">
          审核操作
        </h2>
        <div class="admin-redemption-detail__actions">
          <button
            class="admin-redemption-detail__primary-button"
            type="button"
            :disabled="submitting"
            @click="handleApprove"
          >
            通过
          </button>
        </div>
        <p
          v-if="actionErrorMessage"
          class="admin-redemption-detail__action-error"
        >
          {{ actionErrorMessage }}
        </p>
        <label class="admin-redemption-detail__field">
          <span>驳回原因</span>
          <textarea
            v-model="rejectReason"
            class="admin-redemption-detail__textarea"
            :disabled="submitting"
            placeholder="请输入驳回原因"
            rows="3"
          />
        </label>
        <div class="admin-redemption-detail__actions">
          <button
            class="admin-redemption-detail__danger-button"
            type="button"
            :disabled="submitting"
            @click="handleReject"
          >
            提交驳回
          </button>
        </div>
      </section>

      <section
        v-if="detail.status === 'approved'"
        class="admin-redemption-detail__panel"
      >
        <h2 class="admin-redemption-detail__section-title">
          发货操作
        </h2>
        <label class="admin-redemption-detail__field">
          <span>物流公司</span>
          <input
            v-model="shippingCompany"
            class="admin-redemption-detail__input"
            :disabled="submitting"
            name="company"
            placeholder="请输入物流公司"
            type="text"
          >
        </label>
        <label class="admin-redemption-detail__field">
          <span>物流单号</span>
          <input
            v-model="trackingNo"
            class="admin-redemption-detail__input"
            :disabled="submitting"
            name="trackingNo"
            placeholder="请输入物流单号"
            type="text"
          >
        </label>
        <p
          v-if="actionErrorMessage"
          class="admin-redemption-detail__action-error"
        >
          {{ actionErrorMessage }}
        </p>
        <div class="admin-redemption-detail__actions">
          <button
            class="admin-redemption-detail__primary-button"
            type="button"
            :disabled="submitting"
            @click="handleShip"
          >
            确认发货
          </button>
        </div>
      </section>

      <section class="admin-redemption-detail__panel">
        <h2 class="admin-redemption-detail__section-title">
          状态日志
        </h2>
        <p
          v-if="!detail.statusLogs?.length"
          class="admin-redemption-detail__text"
        >
          暂无状态日志
        </p>
        <article
          v-for="item in detail.statusLogs ?? []"
          :key="`${item.status}-${item.createdAt}`"
          class="admin-redemption-detail__log"
        >
          <p class="admin-redemption-detail__text">
            {{ item.message || '--' }}
          </p>
          <p class="admin-redemption-detail__log-time">
            {{ formatDateTime(item.createdAt) || item.createdAt || '--' }}
          </p>
        </article>
      </section>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatRewardRedemptionStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});
const redemptionId = computed(() => props.route?.params?.id);
const detail = ref(null);
const errorMessage = ref('');
const actionErrorMessage = ref('');
const loading = ref(true);
const rejectReason = ref('');
const shippingCompany = ref('');
const trackingNo = ref('');
const submitting = ref(false);
let latestRequestId = 0;

const trimmedRejectReason = computed(() => rejectReason.value.trim());
const trimmedShippingCompany = computed(() => shippingCompany.value.trim());
const trimmedTrackingNo = computed(() => trackingNo.value.trim());
const receiverAddress = computed(() => {
  const receiver = detail.value?.receiver;

  if (!receiver) {
    return '未填写';
  }

  return (
    `${receiver.province || ''}${receiver.city || ''}${receiver.district || ''}${receiver.address || ''}` ||
    '未填写'
  );
});

function syncForms() {
  rejectReason.value = detail.value?.rejectReason || '';
  shippingCompany.value = detail.value?.shipping?.company || '';
  trackingNo.value = detail.value?.shipping?.trackingNo || '';
  actionErrorMessage.value = '';
}

async function loadDetail(targetRedemptionId = redemptionId.value) {
  if (!targetRedemptionId) {
    detail.value = null;
    errorMessage.value = '';
    loading.value = false;
    syncForms();
    return;
  }

  const requestId = ++latestRequestId;
  errorMessage.value = '';
  actionErrorMessage.value = '';
  loading.value = true;

  try {
    const response = await adminApi.getRewardRedemptionDetail(targetRedemptionId);

    if (requestId !== latestRequestId || redemptionId.value !== targetRedemptionId) {
      return;
    }

    detail.value = response ?? null;
    syncForms();
  } catch (error) {
    if (requestId !== latestRequestId || redemptionId.value !== targetRedemptionId) {
      return;
    }

    detail.value = null;
    errorMessage.value = error.message;
    syncForms();
  } finally {
    if (requestId === latestRequestId && redemptionId.value === targetRedemptionId) {
      loading.value = false;
    }
  }
}

async function withSubmit(action) {
  if (submitting.value || !redemptionId.value) {
    return;
  }

  actionErrorMessage.value = '';
  submitting.value = true;

  try {
    await action();
    await loadDetail(redemptionId.value);
  } catch (error) {
    actionErrorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}

async function handleApprove() {
  await withSubmit(() => adminApi.approveRewardRedemption(redemptionId.value));
}

async function handleReject() {
  if (!trimmedRejectReason.value) {
    actionErrorMessage.value = '请填写驳回原因';
    return;
  }

  await withSubmit(() =>
    adminApi.rejectRewardRedemption(redemptionId.value, {
      reason: trimmedRejectReason.value
    })
  );
}

async function handleShip() {
  if (!trimmedShippingCompany.value || !trimmedTrackingNo.value) {
    actionErrorMessage.value = '请填写物流公司和运单号';
    return;
  }

  await withSubmit(() =>
    adminApi.shipRewardRedemption(redemptionId.value, {
      company: trimmedShippingCompany.value,
      trackingNo: trimmedTrackingNo.value
    })
  );
}

watch(redemptionId, (nextRedemptionId, previousRedemptionId) => {
  if (nextRedemptionId && nextRedemptionId !== previousRedemptionId) {
    detail.value = null;
    loading.value = true;
    void loadDetail(nextRedemptionId);
  }
});

onMounted(loadDetail);
</script>

<style scoped>
.admin-redemption-detail__error,
.admin-redemption-detail__action-error,
.admin-redemption-detail__loading,
.admin-redemption-detail__empty,
.admin-redemption-detail__text,
.admin-redemption-detail__log-time,
.admin-redemption-detail__reason {
  margin: 0;
}

.admin-redemption-detail__error,
.admin-redemption-detail__action-error,
.admin-redemption-detail__reason {
  color: #b91c1c;
}

.admin-redemption-detail__loading,
.admin-redemption-detail__empty,
.admin-redemption-detail__text {
  color: #475569;
}

.admin-redemption-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-redemption-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 0;
  color: #0f172a;
}

.admin-redemption-detail__section-title {
  margin: 0;
  color: #0f172a;
  font-size: 1rem;
}

.admin-redemption-detail__cover {
  width: 100%;
  border-radius: 0.75rem;
  object-fit: cover;
}

.admin-redemption-detail__field {
  display: grid;
  gap: 0.5rem;
  color: #0f172a;
}

.admin-redemption-detail__input,
.admin-redemption-detail__textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.75rem;
  font: inherit;
  color: #0f172a;
  background: #ffffff;
}

.admin-redemption-detail__actions {
  display: flex;
  gap: 0.75rem;
}

.admin-redemption-detail__primary-button,
.admin-redemption-detail__danger-button {
  border: 0;
  border-radius: 999px;
  padding: 0.75rem 1.2rem;
  font: inherit;
  color: #ffffff;
}

.admin-redemption-detail__primary-button {
  background: #0f172a;
}

.admin-redemption-detail__danger-button {
  background: #b91c1c;
}

.admin-redemption-detail__primary-button:disabled,
.admin-redemption-detail__danger-button:disabled {
  opacity: 0.5;
}

.admin-redemption-detail__log {
  display: grid;
  gap: 0.25rem;
}

.admin-redemption-detail__log-time {
  color: #64748b;
  font-size: 0.9rem;
}
</style>
