<template>
  <MobilePage
    eyebrow="Admin Activities"
    title="签到记录"
    subtitle="这里会展示活动签到记录。"
  >
    <p
      v-if="loading"
      class="admin-activity-signins-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-activity-signins-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!items.length"
      title="暂无签到记录"
      description="当前活动还没有签到数据。"
    />

    <section
      v-for="item in items"
      v-else
      :key="item.signinRecordId"
      class="admin-activity-signins-page__card"
    >
      <h2 class="admin-activity-signins-page__name">
        {{ item.userName }}
      </h2>
      <p class="admin-activity-signins-page__meta">
        {{ item.mobile }}
      </p>
      <p class="admin-activity-signins-page__meta">
        {{ item.departmentName }}
      </p>
      <p class="admin-activity-signins-page__meta">
        签到方式：{{ formatSigninMethod(item.signinMethod) }}
      </p>
      <p class="admin-activity-signins-page__meta">
        反馈状态：{{ formatFeedbackReviewStatus(item.feedbackStatus) }}
      </p>
      <p class="admin-activity-signins-page__meta">
        签到时间：{{ formatDateTime(item.signinAt) }}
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
  formatSigninMethod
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

async function loadSignins() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getActivitySignins(props.route.params.activityId, {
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

onMounted(loadSignins);
</script>

<style scoped>
.admin-activity-signins-page__loading,
.admin-activity-signins-page__error,
.admin-activity-signins-page__meta,
.admin-activity-signins-page__name {
  margin: 0;
}

.admin-activity-signins-page__loading {
  color: #64748b;
}

.admin-activity-signins-page__error {
  color: #b91c1c;
}

.admin-activity-signins-page__card {
  display: grid;
  gap: 0.4rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-activity-signins-page__name {
  color: #0f172a;
  font-size: 1rem;
}

.admin-activity-signins-page__meta {
  color: #475569;
}
</style>
