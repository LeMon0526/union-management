<template>
  <MobilePage title="报名名单">
    <template #header>
      <p class="admin-activity-registrations-page__eyebrow">
        Admin Activities
      </p>
      <div class="admin-activity-registrations-page__header-row">
        <div>
          <h1 class="admin-activity-registrations-page__title">
            报名名单
          </h1>
          <p class="admin-activity-registrations-page__subtitle">
            这里会展示活动报名和参与进度。
          </p>
        </div>
        <button
          class="admin-activity-registrations-page__export"
          type="button"
          :disabled="loading || exporting"
          @click="exportRegistrations"
        >
          {{ exporting ? '导出中' : '导出报名信息' }}
        </button>
      </div>
    </template>

    <p
      v-if="exportErrorMessage"
      class="admin-activity-registrations-page__error"
    >
      {{ exportErrorMessage }}
    </p>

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
const exporting = ref(false);
const errorMessage = ref('');
const exportErrorMessage = ref('');

function getListQuery() {
  return {
    page: 1,
    pageSize: 20
  };
}

function extractDownloadFilename(response) {
  const disposition = response?.headers?.get?.('content-disposition') ?? '';
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);

  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }

  const quotedMatch = disposition.match(/filename="([^"]+)"/i);

  return quotedMatch?.[1] ?? '报名名单.xlsx';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function loadRegistrations() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getActivityRegistrations(
      props.route.params.activityId,
      getListQuery()
    );
    items.value = response?.items ?? [];
  } catch (error) {
    items.value = [];
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function exportRegistrations() {
  exporting.value = true;
  exportErrorMessage.value = '';

  try {
    const payload = await adminApi.exportActivityRegistrations(
      props.route.params.activityId,
      getListQuery()
    );
    downloadBlob(payload.blob, extractDownloadFilename(payload.response));
  } catch (error) {
    exportErrorMessage.value = error.message;
  } finally {
    exporting.value = false;
  }
}

onMounted(loadRegistrations);
</script>

<style scoped>
.admin-activity-registrations-page__loading,
.admin-activity-registrations-page__error,
.admin-activity-registrations-page__eyebrow,
.admin-activity-registrations-page__meta,
.admin-activity-registrations-page__name,
.admin-activity-registrations-page__subtitle,
.admin-activity-registrations-page__title {
  margin: 0;
}

.admin-activity-registrations-page__eyebrow {
  color: #64748b;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.admin-activity-registrations-page__header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-activity-registrations-page__title {
  color: #0f172a;
  font-size: 1.35rem;
  line-height: 1.2;
}

.admin-activity-registrations-page__subtitle {
  margin-top: 0.35rem;
  color: #64748b;
  font-size: 0.95rem;
  line-height: 1.5;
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

.admin-activity-registrations-page__export {
  flex: 0 0 auto;
  border: 0;
  border-radius: 0.75rem;
  padding: 0.65rem 0.85rem;
  background: #0f172a;
  color: #ffffff;
  font-size: 0.86rem;
  font-weight: 700;
}

.admin-activity-registrations-page__export:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.admin-activity-registrations-page__name {
  color: #0f172a;
  font-size: 1rem;
}

.admin-activity-registrations-page__meta {
  color: #475569;
}

@media (max-width: 420px) {
  .admin-activity-registrations-page__header-row {
    display: grid;
  }

  .admin-activity-registrations-page__export {
    width: 100%;
  }
}
</style>
