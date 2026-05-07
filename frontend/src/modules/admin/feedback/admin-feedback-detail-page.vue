<template>
  <MobilePage
    eyebrow="Admin Feedback"
    :subtitle="detail?.activity?.title ? `活动：${detail.activity.title}` : '查看反馈详情并处理审核。'"
    title="反馈详情"
  >
    <p
      v-if="loading"
      class="admin-feedback-detail__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-feedback-detail__error"
    >
      {{ errorMessage }}
    </p>

    <p
      v-else-if="!detail"
      class="admin-feedback-detail__empty"
    >
      未找到反馈记录。
    </p>

    <template v-else>
      <div :key="visibleReviewStatus">
        <section class="admin-feedback-detail__panel">
          <p class="admin-feedback-detail__row">
            <span>审核状态</span>
            <strong>{{ formatFeedbackReviewStatus(visibleReviewStatus) }}</strong>
          </p>
          <p class="admin-feedback-detail__row">
            <span>活动</span>
            <strong>{{ detail.activity?.title || '--' }}</strong>
          </p>
          <p class="admin-feedback-detail__row">
            <span>会员</span>
            <strong>{{ detail.member?.name || '--' }}</strong>
          </p>
          <p class="admin-feedback-detail__row">
            <span>部门</span>
            <strong>{{ detail.member?.departmentName || '--' }}</strong>
          </p>
          <p class="admin-feedback-detail__row">
            <span>提交时间</span>
            <strong>{{ formatDateTime(detail.submittedAt) || '--' }}</strong>
          </p>
          <p class="admin-feedback-detail__row">
            <span>反馈版本</span>
            <strong>第 {{ detail.revisionNo ?? 0 }} 次</strong>
          </p>
          <p
            v-if="detail.resubmitFromId != null"
            class="admin-feedback-detail__row"
          >
            <span>重提来源</span>
            <strong>{{ detail.resubmitFromId }}</strong>
          </p>
          <p
            v-if="detail.rejectReason"
            class="admin-feedback-detail__reason"
          >
            驳回原因：{{ detail.rejectReason }}
          </p>
          <p
            v-if="actionErrorMessage"
            class="admin-feedback-detail__action-error"
          >
            {{ actionErrorMessage }}
          </p>
        </section>

        <section class="admin-feedback-detail__panel">
          <h2 class="admin-feedback-detail__section-title">
            反馈内容
          </h2>
          <p class="admin-feedback-detail__text">
            {{ detail.content || '暂无文字反馈。' }}
          </p>
        </section>

        <section class="admin-feedback-detail__panel">
          <div class="admin-feedback-detail__section-head">
            <h2 class="admin-feedback-detail__section-title">
              图片
            </h2>
            <span class="admin-feedback-detail__count">{{ imageAssets.length }} 项</span>
          </div>
          <p
            v-if="!imageAssets.length"
            class="admin-feedback-detail__text"
          >
            未提交图片
          </p>
          <div
            v-else
            class="admin-feedback-detail__image-grid"
          >
            <a
              v-for="asset in imageAssets"
              :key="asset.key"
              :href="asset.href"
              class="admin-feedback-detail__image-link"
              rel="noreferrer"
              target="_blank"
            >
              <img
                :alt="`反馈图片 ${asset.index}`"
                class="admin-feedback-detail__image"
                :src="asset.href"
              >
              <span>{{ asset.label }}</span>
            </a>
          </div>
        </section>

        <section class="admin-feedback-detail__panel">
          <div class="admin-feedback-detail__section-head">
            <h2 class="admin-feedback-detail__section-title">
              视频
            </h2>
            <span class="admin-feedback-detail__count">{{ videoAssets.length }} 项</span>
          </div>
          <p
            v-if="!videoAssets.length"
            class="admin-feedback-detail__text"
          >
            未提交视频
          </p>
          <ul
            v-else
            class="admin-feedback-detail__list"
          >
            <li
              v-for="asset in videoAssets"
              :key="asset.key"
            >
              <a
                :href="asset.href"
                class="admin-feedback-detail__link"
                rel="noreferrer"
                target="_blank"
              >
                {{ asset.label }}
              </a>
            </li>
          </ul>
        </section>

        <section class="admin-feedback-detail__panel">
          <h2 class="admin-feedback-detail__section-title">
            积分记录
          </h2>
          <p class="admin-feedback-detail__text">
            发放：{{ detail.pointsGrantRecord ? `${detail.pointsGrantRecord.points} 分，${formatDateTime(detail.pointsGrantRecord.createdAt)}` : '未发放' }}
          </p>
          <p class="admin-feedback-detail__text">
            回滚：{{ detail.pointsReversalRecord ? `${detail.pointsReversalRecord.points} 分，${formatDateTime(detail.pointsReversalRecord.createdAt)}` : '未回滚' }}
          </p>
        </section>

        <section class="admin-feedback-detail__panel">
          <h2 class="admin-feedback-detail__section-title">
            审核日志
          </h2>
          <p
            v-if="!detail.reviewLogs?.length"
            class="admin-feedback-detail__text"
          >
            暂无审核日志
          </p>
          <article
            v-for="item in detail.reviewLogs ?? []"
            :key="item.reviewLogId || `${item.actionType}-${item.createdAt}`"
            class="admin-feedback-detail__log"
          >
            <p class="admin-feedback-detail__text">
              {{ formatReviewLog(item) }}
            </p>
            <p class="admin-feedback-detail__log-time">
              {{ formatDateTime(item.createdAt) || item.createdAt || '--' }}
            </p>
          </article>
        </section>

        <section
          v-if="visibleReviewStatus === 'pending'"
          class="admin-feedback-detail__panel"
        >
          <h2 class="admin-feedback-detail__section-title">
            审核操作
          </h2>
          <div class="admin-feedback-detail__actions">
            <button
              class="admin-feedback-detail__primary-button"
              type="button"
              :disabled="submitting"
              @click="handleApprove"
            >
              通过
            </button>
          </div>
          <label class="admin-feedback-detail__field">
            <span>驳回原因</span>
            <textarea
              v-model="rejectReason"
              class="admin-feedback-detail__textarea"
              :disabled="submitting"
              placeholder="请输入驳回原因"
              rows="3"
            />
          </label>
          <div class="admin-feedback-detail__actions">
            <button
              class="admin-feedback-detail__danger-button"
              type="button"
              :disabled="submitting"
              @click="handleReject"
            >
              提交驳回
            </button>
          </div>
        </section>
      </div>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createAdminApi } from '../../../api/admin.js';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const feedbackId = computed(() => props.route?.params?.feedbackId);
const detail = ref(null);
const errorMessage = ref('');
const actionErrorMessage = ref('');
const loading = ref(true);
const committedReviewStatus = ref('');
const rejectReason = ref('');
const submitting = ref(false);
let latestRequestId = 0;

const trimmedRejectReason = computed(() => rejectReason.value.trim());
const visibleReviewStatus = computed(() => committedReviewStatus.value || detail.value?.reviewStatus || '');
const imageAssets = computed(() => normalizeAssets(detail.value?.images, 'image'));
const videoAssets = computed(() => normalizeAssets(detail.value?.videos, 'video'));

function normalizeAssets(items = [], kind) {
  return items
    .map((item, index) => {
      const href = item?.url ?? '';

      if (!href) {
        return null;
      }

      return {
        href,
        index: index + 1,
        key: `${kind}-${item?.fileId ?? index + 1}`,
        label: `${kind === 'image' ? '图片' : '视频'} ${index + 1}`
      };
    })
    .filter(Boolean);
}

function formatReviewLog(item) {
  if (!item) {
    return '--';
  }

  if (item.actionType === 'approve') {
    return '审核通过';
  }

  if (item.actionType === 'reject') {
    return item.reason ? `驳回：${item.reason}` : '驳回';
  }

  return item.actionType || '--';
}

function syncRejectReason() {
  rejectReason.value = detail.value?.rejectReason || '';
  actionErrorMessage.value = '';
}

function resolveErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === 'string' && error.trim()) {
    return error;
  }

  return '加载反馈详情失败';
}

async function loadDetail(
  targetFeedbackId = feedbackId.value,
  { committedReviewStatus: nextCommittedReviewStatus = '', preserveDetail = false } = {}
) {
  if (!targetFeedbackId) {
    detail.value = null;
    errorMessage.value = '';
    actionErrorMessage.value = '';
    committedReviewStatus.value = '';
    loading.value = false;
    syncRejectReason();
    return;
  }

  const requestId = ++latestRequestId;

  if (!preserveDetail || !detail.value) {
    loading.value = true;
  }

  if (!preserveDetail) {
    errorMessage.value = '';
    actionErrorMessage.value = '';
    committedReviewStatus.value = '';
  }

  try {
    const nextDetail = await adminApi.getFeedbackDetail(targetFeedbackId);

    if (requestId !== latestRequestId || feedbackId.value !== targetFeedbackId) {
      return;
    }

    detail.value = nextDetail ?? null;
    committedReviewStatus.value = '';
    syncRejectReason();
  } catch (error) {
    if (requestId !== latestRequestId || feedbackId.value !== targetFeedbackId) {
      return;
    }

    if (preserveDetail) {
      if (nextCommittedReviewStatus) {
        if (detail.value) {
          detail.value = {
            ...detail.value,
            reviewStatus: nextCommittedReviewStatus
          };
        }

        committedReviewStatus.value = nextCommittedReviewStatus;
      }

      throw error;
    }

    detail.value = null;
    committedReviewStatus.value = '';
    errorMessage.value = resolveErrorMessage(error);
    syncRejectReason();
  } finally {
    if (requestId === latestRequestId && feedbackId.value === targetFeedbackId && (!preserveDetail || !detail.value)) {
      loading.value = false;
    }
  }
}

async function withSubmit(action, nextCommittedReviewStatus) {
  if (submitting.value || !feedbackId.value) {
    return;
  }

  actionErrorMessage.value = '';
  submitting.value = true;

  try {
    await action();
    await loadDetail(feedbackId.value, {
      committedReviewStatus: nextCommittedReviewStatus,
      preserveDetail: true
    });
  } catch (error) {
    actionErrorMessage.value = resolveErrorMessage(error);
  } finally {
    submitting.value = false;
  }
}

async function handleApprove() {
  await withSubmit(() => adminApi.approveFeedback(feedbackId.value), 'approved');
}

async function handleReject() {
  if (!trimmedRejectReason.value) {
    actionErrorMessage.value = '请填写驳回原因';
    return;
  }

  await withSubmit(
    () =>
      adminApi.rejectFeedback(feedbackId.value, {
        reason: trimmedRejectReason.value
      }),
    'rejected'
  );
}

watch(feedbackId, (nextFeedbackId, previousFeedbackId) => {
  if (nextFeedbackId && nextFeedbackId !== previousFeedbackId) {
    detail.value = null;
    loading.value = true;
    void loadDetail(nextFeedbackId);
  }
});

onMounted(loadDetail);
</script>

<style scoped>
.admin-feedback-detail__loading,
.admin-feedback-detail__error,
.admin-feedback-detail__empty,
.admin-feedback-detail__text,
.admin-feedback-detail__action-error,
.admin-feedback-detail__log-time,
.admin-feedback-detail__reason {
  margin: 0;
}

.admin-feedback-detail__loading,
.admin-feedback-detail__empty,
.admin-feedback-detail__text {
  color: #475569;
}

.admin-feedback-detail__error,
.admin-feedback-detail__action-error,
.admin-feedback-detail__reason {
  color: #b91c1c;
}

.admin-feedback-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-feedback-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 0;
  color: #0f172a;
}

.admin-feedback-detail__section-title {
  margin: 0;
  color: #0f172a;
  font-size: 1rem;
}

.admin-feedback-detail__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-feedback-detail__count {
  color: #64748b;
  font-size: 0.9rem;
}

.admin-feedback-detail__list {
  margin: 0;
  padding-left: 1.1rem;
  color: #0f172a;
}

.admin-feedback-detail__link {
  color: #0f172a;
}

.admin-feedback-detail__image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.75rem;
}

.admin-feedback-detail__image-link {
  display: grid;
  gap: 0.45rem;
  color: #0f172a;
  text-decoration: none;
}

.admin-feedback-detail__image {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 0.75rem;
  object-fit: cover;
  background: #e2e8f0;
}

.admin-feedback-detail__image-link span {
  color: #475569;
  font-size: 0.9rem;
}

.admin-feedback-detail__field {
  display: grid;
  gap: 0.5rem;
  color: #0f172a;
}

.admin-feedback-detail__textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.75rem;
  font: inherit;
  color: #0f172a;
  background: #ffffff;
}

.admin-feedback-detail__actions {
  display: flex;
  gap: 0.75rem;
}

.admin-feedback-detail__primary-button,
.admin-feedback-detail__danger-button {
  border: 0;
  border-radius: 999px;
  padding: 0.75rem 1.2rem;
  font: inherit;
  color: #ffffff;
}

.admin-feedback-detail__primary-button {
  background: #0f172a;
}

.admin-feedback-detail__danger-button {
  background: #b91c1c;
}

.admin-feedback-detail__primary-button:disabled,
.admin-feedback-detail__danger-button:disabled {
  opacity: 0.5;
}

.admin-feedback-detail__log {
  display: grid;
  gap: 0.25rem;
}

.admin-feedback-detail__log-time {
  color: #64748b;
  font-size: 0.9rem;
}
</style>
