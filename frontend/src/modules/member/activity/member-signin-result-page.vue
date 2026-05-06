<template>
  <MobilePage
    eyebrow="Signin Result"
    :subtitle="resultMessage"
    :title="statusTitle"
  >
    <p
      v-if="detailError"
      class="member-signin-result-page__error"
    >
      {{ detailError }}
    </p>

    <section
      v-if="detail"
      class="member-signin-result-page__panel"
    >
      <h2 class="member-signin-result-page__title">
        {{ detail.title }}
      </h2>
      <p class="member-signin-result-page__meta">
        {{ formatDateTime(detail.startAt) }}
      </p>
      <p class="member-signin-result-page__meta">
        {{ detail.location }}
      </p>
      <p
        v-if="isSuccess && pointsText"
        class="member-signin-result-page__points"
      >
        {{ pointsText }}
      </p>
    </section>

    <div class="member-signin-result-page__actions">
      <RouterLink
        class="member-signin-result-page__link"
        :to="`/activities/${activityId}`"
      >
        返回活动详情
      </RouterLink>
      <RouterLink
        v-if="isSuccess"
        class="member-signin-result-page__link member-signin-result-page__link--secondary"
        to="/my-activities"
      >
        返回我的活动
      </RouterLink>
    </div>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { RouterLink } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {}, query: {} })
  }
});

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const detail = ref(null);
const detailError = ref('');
const activityId = computed(() => props.route?.params?.activityId ?? '');
const isSuccess = computed(() => props.route?.query?.status === 'success');
const resultMessage = computed(() => props.route?.query?.message || '请返回活动详情重试。');
const statusTitle = computed(() => (isSuccess.value ? '签到成功' : '签到失败'));
const pointsText = computed(() => {
  const value = props.route?.query?.pointsGranted;

  return isSuccess.value && value ? `获得积分 ${value}` : '';
});

async function loadDetail(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    detail.value = null;
    detailError.value = '';
    return;
  }

  detailError.value = '';

  try {
    const nextDetail = await memberApi.getActivityDetail(targetActivityId);

    if (activityId.value !== targetActivityId) {
      return;
    }

    detail.value = nextDetail;
  } catch (error) {
    if (activityId.value !== targetActivityId) {
      return;
    }

    detail.value = null;
    detailError.value = error.message;
  }
}

onMounted(loadDetail);
watch(activityId, (nextActivityId, previousActivityId) => {
  if (nextActivityId && nextActivityId !== previousActivityId) {
    detail.value = null;
    loadDetail(nextActivityId);
  }
});
</script>

<style scoped>
.member-signin-result-page__error,
.member-signin-result-page__meta,
.member-signin-result-page__points,
.member-signin-result-page__title {
  margin: 0;
}

.member-signin-result-page__error {
  color: #b91c1c;
}

.member-signin-result-page__panel {
  display: grid;
  gap: 0.55rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.member-signin-result-page__title {
  color: #0f172a;
  font-size: 1.05rem;
  font-weight: 700;
}

.member-signin-result-page__meta {
  color: #475569;
}

.member-signin-result-page__points {
  color: #0f172a;
  font-weight: 700;
}

.member-signin-result-page__actions {
  display: grid;
  gap: 0.75rem;
}

.member-signin-result-page__link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.9rem;
  padding: 0.85rem 1rem;
  background: #0f172a;
  color: #ffffff;
  font-weight: 700;
  text-decoration: none;
}

.member-signin-result-page__link--secondary {
  background: #e2e8f0;
  color: #475569;
}
</style>
