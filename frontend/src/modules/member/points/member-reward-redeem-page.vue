<template>
  <MobilePage
    eyebrow="Member Rewards"
    :title="reward?.name ?? '兑换申请'"
    subtitle="填写收货信息并提交兑换申请。"
  >
    <p
      v-if="errorMessage"
      class="redeem-page__error"
    >
      {{ errorMessage }}
    </p>
    <div
      v-else-if="loading"
      class="redeem-page__loading"
    >
      正在加载奖品信息...
    </div>
    <div
      v-else-if="!reward"
      class="redeem-page__empty"
    >
      未找到奖品信息。
    </div>
    <div
      v-else-if="!reward.canRedeem"
      class="redeem-page__blocked"
    >
      {{ reward.redeemDisabledReason || '当前不可兑换' }}
    </div>
    <form
      v-else
      class="redeem-form"
      @submit.prevent="handleSubmit"
    >
      <section class="redeem-form__panel">
        <div class="redeem-form__row">
          <span>兑换积分</span>
          <strong>{{ reward.pointsCost }} 积分</strong>
        </div>
        <div class="redeem-form__row">
          <span>库存</span>
          <strong>{{ reward.availableStock }}</strong>
        </div>
      </section>

      <section class="redeem-form__panel">
        <label class="redeem-form__field">
          <span>数量</span>
          <input
            v-model="form.quantity"
            min="1"
            name="quantity"
            type="number"
          >
        </label>
        <label class="redeem-form__field">
          <span>收件人</span>
          <input
            v-model="form.receiverName"
            name="receiverName"
            type="text"
          >
        </label>
        <label class="redeem-form__field">
          <span>联系电话</span>
          <input
            v-model="form.receiverMobile"
            name="receiverMobile"
            type="text"
          >
        </label>
        <label class="redeem-form__field">
          <span>省份</span>
          <input
            v-model="form.receiverProvince"
            name="receiverProvince"
            type="text"
          >
        </label>
        <label class="redeem-form__field">
          <span>城市</span>
          <input
            v-model="form.receiverCity"
            name="receiverCity"
            type="text"
          >
        </label>
        <label class="redeem-form__field">
          <span>区县</span>
          <input
            v-model="form.receiverDistrict"
            name="receiverDistrict"
            type="text"
          >
        </label>
        <label class="redeem-form__field">
          <span>详细地址</span>
          <textarea
            v-model="form.receiverAddress"
            name="receiverAddress"
            rows="3"
          />
        </label>
        <label class="redeem-form__field">
          <span>备注</span>
          <textarea
            v-model="form.remark"
            name="remark"
            rows="3"
          />
        </label>
      </section>

      <p
        v-if="submitError"
        class="redeem-form__error"
      >
        {{ submitError }}
      </p>

      <button
        :disabled="submitting"
        type="submit"
      >
        {{ submitting ? '提交中...' : '提交兑换' }}
      </button>
    </form>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';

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
const rewardId = computed(() => props.route?.params?.rewardId);
const reward = ref(null);
const loading = ref(true);
const submitting = ref(false);
const errorMessage = ref('');
const submitError = ref('');
const form = reactive({
  quantity: 1,
  receiverAddress: '',
  receiverCity: '',
  receiverDistrict: '',
  receiverMobile: '',
  receiverName: '',
  receiverProvince: '',
  remark: ''
});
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

async function handleSubmit() {
  if (submitting.value) {
    return;
  }

  submitError.value = '';
  submitting.value = true;

  try {
    const payload = await memberApi.createRewardRedemption({
      quantity: Number(form.quantity) || 1,
      receiverAddress: form.receiverAddress,
      receiverCity: form.receiverCity,
      receiverDistrict: form.receiverDistrict,
      receiverMobile: form.receiverMobile,
      receiverName: form.receiverName,
      receiverProvince: form.receiverProvince,
      remark: form.remark,
      rewardItemId: Number(rewardId.value)
    });

    router.push(`/reward-redemptions/${payload.redemptionId}`);
  } catch (error) {
    submitError.value = error.message;
  } finally {
    submitting.value = false;
  }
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
    submitError.value = '';
    void loadReward(nextRewardId);
  }
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
});
</script>

<style scoped>
.redeem-page__error {
  margin: 0;
  color: #b91c1c;
}

.redeem-page__loading,
.redeem-page__empty,
.redeem-page__blocked {
  color: #64748b;
}

.redeem-form {
  display: grid;
  gap: 0.75rem;
}

.redeem-form__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.redeem-form__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: #0f172a;
}

.redeem-form__field {
  display: grid;
  gap: 0.35rem;
  color: #0f172a;
}

.redeem-form__field input,
.redeem-form__field textarea {
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.8rem 0.9rem;
  font: inherit;
  color: inherit;
  background: #ffffff;
}

.redeem-form__error {
  margin: 0;
  color: #b91c1c;
}

button[type='submit'] {
  border: 0;
  border-radius: 0.9rem;
  background: #0f172a;
  color: #ffffff;
  padding: 0.85rem 1rem;
  font: inherit;
  font-weight: 700;
}

button[type='submit']:disabled {
  opacity: 0.6;
}
</style>
