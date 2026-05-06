<template>
  <MobilePage
    eyebrow="Member Feedback"
    title="反馈详情"
  >
    <p
      v-if="errorMessage"
      class="feedback-detail__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="notFound"
      description="当前活动还没有反馈记录。"
      title="暂无反馈"
    />

    <EmptyState
      v-else-if="!feedback"
      description="反馈详情加载中，请稍后。"
      title="正在加载"
    />

    <template v-else>
      <section class="feedback-detail__panel">
        <div class="feedback-detail__row">
          <span>审核状态</span>
          <StatusBadge :tone="reviewStatusTone">
            {{ formatFeedbackReviewStatus(feedback.reviewStatus) }}
          </StatusBadge>
        </div>
        <div class="feedback-detail__row">
          <span>提交时间</span>
          <strong>{{ formatDateTime(feedback.submittedAt) }}</strong>
        </div>
      </section>

      <section class="feedback-detail__panel">
        <h2 class="feedback-detail__section-title">
          文字反馈
        </h2>
        <p class="feedback-detail__content">
          {{ feedback.content || '暂无文字反馈。' }}
        </p>
      </section>

      <section class="feedback-detail__panel">
        <div class="feedback-detail__section-head">
          <h2 class="feedback-detail__section-title">
            已提交图片
          </h2>
          <span class="feedback-detail__count">{{ imageAssets.length }} 项</span>
        </div>
        <p
          v-if="!imageAssets.length"
          class="feedback-detail__content"
        >
          未提交图片
        </p>
        <ul
          v-else
          class="feedback-detail__list"
        >
          <li
            v-for="asset in imageAssets"
            :key="asset.key"
          >
            <a
              class="feedback-detail__asset-link"
              :href="asset.href"
              target="_blank"
              rel="noreferrer"
            >
              {{ asset.label }}
            </a>
          </li>
        </ul>
      </section>

      <section class="feedback-detail__panel">
        <div class="feedback-detail__section-head">
          <h2 class="feedback-detail__section-title">
            已提交视频
          </h2>
          <span class="feedback-detail__count">{{ videoAssets.length }} 项</span>
        </div>
        <p
          v-if="!videoAssets.length"
          class="feedback-detail__content"
        >
          未提交视频
        </p>
        <ul
          v-else
          class="feedback-detail__list"
        >
          <li
            v-for="asset in videoAssets"
            :key="asset.key"
          >
            <a
              class="feedback-detail__asset-link"
              :href="asset.href"
              target="_blank"
              rel="noreferrer"
            >
              {{ asset.label }}
            </a>
          </li>
        </ul>
      </section>

      <section
        v-if="feedback.rejectReason"
        class="feedback-detail__panel"
      >
        <h2 class="feedback-detail__section-title">
          驳回原因
        </h2>
        <p class="feedback-detail__content">
          {{ feedback.rejectReason }}
        </p>
      </section>

      <RouterLink
        v-if="feedback.reviewStatus === 'rejected'"
        class="feedback-detail__resubmit"
        :to="`/activities/${activityId}/feedback/write`"
      >
        重新填报
      </RouterLink>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { RouterLink } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import StatusBadge from '../../../shared/components/status-badge.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime, formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});

const feedback = ref(null);
const errorMessage = ref('');
const notFound = ref(false);
const activityId = computed(() => props.route?.params?.activityId);
let latestRequestId = 0;

const reviewStatusTone = computed(() => {
  switch (feedback.value?.reviewStatus) {
    case 'approved':
      return 'success';
    case 'rejected':
      return 'danger';
    default:
      return 'warning';
  }
});

function normalizeAssets(items = [], kind) {
  return items
    .map((item, index) => {
      const fileId = item?.fileId ?? `${kind}-${index + 1}`;
      const href = item?.url ?? '';

      if (!href) {
        return null;
      }

      return {
        href,
        key: `${kind}-${fileId}`,
        label: `${kind === 'image' ? '图片' : '视频'} ${index + 1}`
      };
    })
    .filter(Boolean);
}

const imageAssets = computed(() => normalizeAssets(feedback.value?.images, 'image'));
const videoAssets = computed(() => normalizeAssets(feedback.value?.videos, 'video'));

async function loadFeedback(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    feedback.value = null;
    errorMessage.value = '';
    notFound.value = false;
    return;
  }

  const requestId = ++latestRequestId;
  errorMessage.value = '';
  notFound.value = false;
  feedback.value = null;

  try {
    const nextFeedback = await memberApi.getActivityFeedback(targetActivityId);

    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    feedback.value = nextFeedback;
  } catch (error) {
    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    if (error?.status === 404) {
      notFound.value = true;
      return;
    }

    errorMessage.value = error.message;
  }
}

onMounted(loadFeedback);
watch(activityId, (nextActivityId, previousActivityId) => {
  if (nextActivityId && nextActivityId !== previousActivityId) {
    loadFeedback(nextActivityId);
  }
});
</script>

<style scoped>
.feedback-detail__error {
  margin: 0;
  color: #b91c1c;
}

.feedback-detail__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.feedback-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: #475569;
}

.feedback-detail__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.feedback-detail__row strong {
  color: #0f172a;
  text-align: right;
}

.feedback-detail__section-title {
  margin: 0;
  color: #0f172a;
  font-size: 1rem;
}

.feedback-detail__content {
  margin: 0;
  color: #334155;
  line-height: 1.7;
  white-space: pre-wrap;
}

.feedback-detail__count {
  color: #64748b;
  font-size: 0.9rem;
}

.feedback-detail__list {
  margin: 0;
  padding-left: 1.2rem;
  color: #334155;
}

.feedback-detail__asset-link {
  color: #2563eb;
  word-break: break-all;
}

.feedback-detail__resubmit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.9rem;
  background: #0f172a;
  color: #ffffff;
  font: inherit;
  font-weight: 700;
  padding: 0.85rem 1rem;
  text-decoration: none;
}
</style>
