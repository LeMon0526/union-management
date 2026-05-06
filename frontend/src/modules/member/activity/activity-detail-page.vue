<template>
  <MobilePage
    eyebrow="Activity Detail"
    :subtitle="detail?.summary ?? ''"
    :title="detail?.title ?? '活动详情'"
  >
    <p
      v-if="errorMessage"
      class="activity-detail__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-if="!detail"
      description="活动详情加载中，请稍后。"
      title="正在加载"
    />

    <template v-else>
      <section class="activity-detail__panel">
        <div class="activity-detail__row">
          <span>活动时间</span>
          <strong>{{ formatDateTime(detail.startAt) }}</strong>
        </div>
        <div class="activity-detail__row">
          <span>活动地点</span>
          <strong>{{ detail.location }}</strong>
        </div>
        <div class="activity-detail__row">
          <span>报名状态</span>
          <strong>{{ formatSignupStatus(detail.signupStatus) }}</strong>
        </div>
        <div class="activity-detail__row">
          <span>名额占用</span>
          <strong>{{ formatCapacity(detail.registeredCount, detail.capacity) }}</strong>
        </div>
        <div class="activity-detail__row">
          <span>当前进度</span>
          <strong>{{ formatRegistrationStatus(detail.registrationStatus) }}</strong>
        </div>
      </section>

      <section class="activity-detail__actions">
        <button
          v-if="detail.canRegister"
          class="activity-detail__primary"
          :disabled="isRegistering"
          type="button"
          @click="handleRegister"
        >
          {{ isRegistering ? '报名中...' : '立即报名' }}
        </button>
        <button
          v-else-if="detail.canSignin"
          class="activity-detail__primary"
          type="button"
          @click="handleGoToSigninScan"
        >
          去签到
        </button>
        <p
          v-else
          class="activity-detail__status"
        >
          {{ formatRegistrationStatus(detail.registrationStatus) }}
        </p>

        <button
          v-if="detail.canCancelRegistration"
          class="activity-detail__secondary-button"
          :disabled="isCancelling"
          type="button"
          @click="handleCancelRegistration"
        >
          {{ isCancelling ? '取消中...' : '取消报名' }}
        </button>

        <RouterLink
          v-if="feedbackAction"
          class="activity-detail__secondary"
          :to="feedbackAction.to"
        >
          {{ feedbackAction.label }}
        </RouterLink>
      </section>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { RouterLink, useRouter } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import {
  formatCapacity,
  formatDateTime,
  formatRegistrationStatus,
  formatSignupStatus
} from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const router = useRouter();
const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const detail = ref(null);
const errorMessage = ref('');
const isCancelling = ref(false);
const registeringActivityId = ref(null);
const activityId = computed(() => props.route?.params?.activityId);
const isRegistering = computed(() => registeringActivityId.value === activityId.value);
const feedbackAction = computed(() => {
  if (!activityId.value || !detail.value) {
    return null;
  }

  if (detail.value.canSubmitFeedback) {
    return {
      label: '去反馈',
      to: `/activities/${activityId.value}/feedback/write`
    };
  }

  if (detail.value.canResubmitFeedback) {
    return {
      label: '重新填报',
      to: `/activities/${activityId.value}/feedback/write`
    };
  }

  if (detail.value.feedbackStatus === 'submitted') {
    return {
      label: '查看反馈',
      to: `/activities/${activityId.value}/feedback`
    };
  }

  return null;
});
let latestDetailRequestId = 0;

async function loadDetail(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    detail.value = null;
    return;
  }

  const requestId = ++latestDetailRequestId;
  errorMessage.value = '';

  try {
    const nextDetail = await memberApi.getActivityDetail(targetActivityId);

    if (requestId !== latestDetailRequestId || activityId.value !== targetActivityId) {
      return;
    }

    detail.value = nextDetail;
  } catch (error) {
    if (requestId !== latestDetailRequestId || activityId.value !== targetActivityId) {
      return;
    }

    errorMessage.value = error.message;
    detail.value = null;
  }
}

async function handleGoToSigninScan() {
  if (!activityId.value) {
    return;
  }

  await router.push(`/activities/${activityId.value}/signin-scan`);
}

async function handleRegister() {
  const targetActivityId = activityId.value;

  if (registeringActivityId.value || !targetActivityId) {
    return;
  }

  registeringActivityId.value = targetActivityId;
  errorMessage.value = '';

  try {
    await memberApi.registerActivity(targetActivityId);

    if (activityId.value !== targetActivityId) {
      return;
    }

    await loadDetail(targetActivityId);
  } catch (error) {
    if (activityId.value === targetActivityId) {
      errorMessage.value = error.message;
    }
  } finally {
    if (registeringActivityId.value === targetActivityId) {
      registeringActivityId.value = null;
    }
  }
}

async function handleCancelRegistration() {
  const targetActivityId = activityId.value;

  if (!targetActivityId || isCancelling.value) {
    return;
  }

  isCancelling.value = true;
  errorMessage.value = '';

  try {
    await memberApi.cancelActivityRegistration(targetActivityId);

    if (activityId.value !== targetActivityId) {
      return;
    }

    await loadDetail(targetActivityId);
  } catch (error) {
    if (activityId.value === targetActivityId) {
      errorMessage.value = error.message;
    }
  } finally {
    if (activityId.value === targetActivityId) {
      isCancelling.value = false;
    }
  }
}

onMounted(loadDetail);
watch(activityId, (nextActivityId, previousActivityId) => {
  errorMessage.value = '';
  isCancelling.value = false;
  registeringActivityId.value = null;

  if (nextActivityId && nextActivityId !== previousActivityId) {
    detail.value = null;
    loadDetail(nextActivityId);
  }
});
</script>

<style scoped>
.activity-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.activity-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: #475569;
}

.activity-detail__row strong {
  color: #0f172a;
  text-align: right;
}

.activity-detail__actions {
  display: grid;
  gap: 0.75rem;
}

.activity-detail__primary,
.activity-detail__secondary,
.activity-detail__secondary-button {
  border: 0;
  border-radius: 0.9rem;
  padding: 0.85rem 1rem;
  font: inherit;
  font-weight: 700;
}

.activity-detail__primary {
  background: #0f172a;
  color: #ffffff;
}

.activity-detail__secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #e2e8f0;
  color: #64748b;
  text-decoration: none;
}

.activity-detail__secondary-button {
  background: #e2e8f0;
  color: #475569;
}

.activity-detail__signin-form {
  display: grid;
  gap: 0.65rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.activity-detail__signin-label {
  color: #0f172a;
  font-weight: 700;
}

.activity-detail__signin-input {
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.8rem 0.9rem;
  font: inherit;
  color: #0f172a;
  background: #ffffff;
}

.activity-detail__status,
.activity-detail__error {
  margin: 0;
}

.activity-detail__status {
  color: #0f172a;
  font-weight: 700;
}

.activity-detail__error {
  color: #b91c1c;
}
</style>
