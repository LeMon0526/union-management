<template>
  <MobilePage
    eyebrow="Admin Activities"
    title="报名名单"
    subtitle="这里会展示活动报名和参与进度。"
  >
    <p
      v-if="loading"
      class="admin-activity-registrations-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-activity-registrations-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!items.length"
      title="暂无报名记录"
      description="当前活动还没有报名数据。"
    />

    <section
      v-for="item in items"
      v-else
      :key="item.registrationId"
      class="admin-activity-registrations-page__card"
    >
      <h2 class="admin-activity-registrations-page__name">
        {{ item.userName }}
      </h2>
      <p class="admin-activity-registrations-page__meta">
        {{ item.mobile }}
      </p>
      <p class="admin-activity-registrations-page__meta">
        {{ item.departmentName }}
      </p>
      <p class="admin-activity-registrations-page__meta">
        报名状态：{{ formatRegistrationStatus(item.registrationStatus) }}
      </p>
      <p class="admin-activity-registrations-page__meta">
        签到状态：{{ item.signinStatus === 'success' ? '已签到' : '未签到' }}
      </p>
      <p class="admin-activity-registrations-page__meta">
        反馈状态：{{ formatFeedbackReviewStatus(item.feedbackStatus) }}
      </p>
      <p class="admin-activity-registrations-page__meta">
        报名时间：{{ formatDateTime(item.registeredAt) }}
      </p>
    </section>
  </MobilePage>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import {
  formatDateTime,
  formatFeedbackReviewStatus,
  formatRegistrationStatus
} from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    required: true
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const items = ref([]);
const loading = ref(true);
const errorMessage = ref('');

async function loadRegistrations() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getActivityRegistrations(props.route.params.activityId, {
      page: 1,
      pageSize: 20
    });
    items.value = response?.items ?? [];
  } catch (error) {
    items.value = [];
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(loadRegistrations);
</script>

<style scoped>
.admin-activity-registrations-page__loading,
.admin-activity-registrations-page__error,
.admin-activity-registrations-page__meta,
.admin-activity-registrations-page__name {
  margin: 0;
}

.admin-activity-registrations-page__loading {
  color: #64748b;
}

.admin-activity-registrations-page__error {
  color: #b91c1c;
}

.admin-activity-registrations-page__card {
  display: grid;
  gap: 0.4rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-activity-registrations-page__name {
  color: #0f172a;
  font-size: 1rem;
}

.admin-activity-registrations-page__meta {
  color: #475569;
}
</style>
