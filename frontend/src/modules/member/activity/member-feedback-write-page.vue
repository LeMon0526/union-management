<template>
  <MobilePage
    eyebrow="Member Feedback"
    subtitle="当前为演示素材提交流程。"
    title="反馈提交"
  >
    <p
      v-if="errorMessage"
      class="feedback-write__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-if="loading"
      description="正在检查当前反馈状态，请稍后。"
      title="正在加载"
    />

    <EmptyState
      v-else-if="isBlocked"
      description="当前反馈已提交，暂不支持编辑。"
      title="无法编辑"
    >
      <template #actions>
        <RouterLink
          class="feedback-write__detail-link"
          :to="detailPath"
        >
          反馈详情
        </RouterLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="isError"
      :description="errorMessage || '当前反馈状态检查失败，请稍后重试。'"
      title="暂时无法提交"
    >
      <template #actions>
        <button
          class="feedback-write__retry"
          type="button"
          @click="handleRetry"
        >
          重试
        </button>
      </template>
    </EmptyState>

    <form
      v-else
      class="feedback-write__form"
      @submit.prevent="handleSubmit"
    >
      <section class="feedback-write__panel">
        <div class="feedback-write__row">
          <span>反馈模式</span>
          <StatusBadge :tone="modeTone">
            {{ modeLabel }}
          </StatusBadge>
        </div>
        <p
          v-if="feedback"
          class="feedback-write__hint"
        >
          当前反馈状态：{{ formatFeedbackReviewStatus(feedback.reviewStatus) }}
        </p>
        <p
          v-if="isResubmit && feedback?.rejectReason"
          class="feedback-write__hint feedback-write__hint--danger"
        >
          驳回原因：{{ feedback.rejectReason }}
        </p>
        <p class="feedback-write__hint">
          支持 JPG、PNG、WebP 图片，最多 {{ maxImageCount }} 张，单张不超过 {{ maxImageSizeMb }}MB。
        </p>
      </section>

      <section class="feedback-write__panel">
        <label class="feedback-write__field">
          <span>文字反馈</span>
          <textarea
            v-model="content"
            class="feedback-write__textarea"
            placeholder="请填写更具体的活动感受、现场观察和建议。"
            rows="6"
          />
        </label>
      </section>

      <section class="feedback-write__panel">
        <div class="feedback-write__section-head">
          <h2 class="feedback-write__section-title">
            上传图片
          </h2>
          <span class="feedback-write__section-count">{{ selectedImages.length }}/{{ maxImageCount }}</span>
        </div>
        <label class="feedback-write__upload">
          <input
            accept="image/jpeg,image/png,image/webp"
            class="feedback-write__file-input"
            multiple
            type="file"
            @change="handleImageChange"
          >
          <span>选择图片</span>
        </label>
        <div
          v-if="selectedImages.length"
          class="feedback-write__preview-grid"
        >
          <article
            v-for="item in selectedImages"
            :key="item.id"
            class="feedback-write__preview"
          >
            <img
              :alt="item.file.name"
              class="feedback-write__preview-image"
              :src="item.previewUrl"
            >
            <div class="feedback-write__preview-meta">
              <span>{{ item.file.name }}</span>
              <small>{{ formatFileSize(item.file.size) }}</small>
            </div>
            <button
              aria-label="移除图片"
              class="feedback-write__remove"
              type="button"
              @click="removeImage(item.id)"
            >
              移除
            </button>
          </article>
        </div>
      </section>

      <button
        class="feedback-write__submit"
        :disabled="submitting"
        type="submit"
      >
        {{ submitting ? '提交中...' : submitButtonLabel }}
      </button>
    </form>
  </MobilePage>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import { createCommonApi } from '../../../api/common.js';
import { createMemberApi } from '../../../api/member.js';
import { RouterLink, useRouter } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import StatusBadge from '../../../shared/components/status-badge.vue';
import { session } from '../../../shared/stores/session.js';
import { formatFeedbackReviewStatus } from '../../../shared/utils/format.js';

const maxImageCount = 9;
const maxImageSize = 5 * 1024 * 1024;
const maxImageSizeMb = Math.round(maxImageSize / 1024 / 1024);
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const props = defineProps({
  route: {
    type: Object,
    default: () => ({ params: {} })
  }
});

const memberApi = createMemberApi({
  getUserId: () => session.selectedUserId.value
});
const commonApi = createCommonApi({
  getUserId: () => session.selectedUserId.value
});

const router = useRouter();
const activityId = computed(() => props.route?.params?.activityId);
const detailPath = computed(() => `/activities/${activityId.value}/feedback`);
const feedback = ref(null);
const loading = ref(true);
const submitting = ref(false);
const errorMessage = ref('');
const content = ref('');
const selectedImages = ref([]);
const mode = ref('create');
let latestRequestId = 0;
let latestSubmitRequestId = 0;
let nextImageId = 1;

const isResubmit = computed(() => mode.value === 'resubmit');
const isBlocked = computed(() => mode.value === 'blocked');
const isError = computed(() => mode.value === 'error');
const modeLabel = computed(() => {
  if (mode.value === 'resubmit') {
    return '重新填报';
  }

  if (mode.value === 'blocked') {
    return '无法编辑';
  }

  return '首次提交';
});

const modeTone = computed(() => {
  if (mode.value === 'resubmit') {
    return 'danger';
  }

  if (mode.value === 'blocked') {
    return 'warning';
  }

  return 'success';
});

const submitButtonLabel = computed(() => (isResubmit.value ? '提交重填' : '提交反馈'));

function resetDraft() {
  content.value = '';
  selectedImages.value = [];
}

function formatFileSize(size) {
  if (size >= 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(1)}MB`;
  }

  return `${Math.max(1, Math.round(size / 1024))}KB`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener('load', () => {
      resolve(String(reader.result ?? ''));
    });
    reader.addEventListener('error', () => {
      reject(new Error('图片读取失败，请重新选择。'));
    });
    reader.readAsDataURL(file);
  });
}

function validateImageFile(file) {
  if (!allowedImageTypes.has(file.type)) {
    return '仅支持 JPG、PNG、WebP 图片。';
  }

  if (file.size > maxImageSize) {
    return `单张图片不能超过 ${maxImageSizeMb}MB。`;
  }

  return '';
}

async function handleImageChange(event) {
  const files = Array.from(event.target.files ?? []);
  event.target.value = '';

  if (!files.length) {
    return;
  }

  if (selectedImages.value.length + files.length > maxImageCount) {
    errorMessage.value = `最多只能上传 ${maxImageCount} 张图片。`;
    return;
  }

  for (const file of files) {
    const validationMessage = validateImageFile(file);

    if (validationMessage) {
      errorMessage.value = validationMessage;
      return;
    }
  }

  const nextImages = [];

  for (const file of files) {
    nextImages.push({
      file,
      id: nextImageId,
      previewUrl: await readFileAsDataUrl(file)
    });
    nextImageId += 1;
  }

  errorMessage.value = '';
  selectedImages.value = [...selectedImages.value, ...nextImages];
}

function removeImage(id) {
  selectedImages.value = selectedImages.value.filter((item) => item.id !== id);
}

async function uploadSelectedImages() {
  const uploadedImages = [];

  for (const item of selectedImages.value) {
    const uploaded = await commonApi.uploadFile({
      bizType: 'feedback_image',
      fileName: item.file.name,
      mimeType: item.file.type,
      fileSize: item.file.size,
      dataUrl: item.previewUrl
    });

    uploadedImages.push(uploaded);
  }

  return uploadedImages;
}

async function loadFeedback(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    feedback.value = null;
    mode.value = 'create';
    loading.value = false;
    resetDraft();
    return;
  }

  const requestId = ++latestRequestId;
  loading.value = true;
  errorMessage.value = '';
  mode.value = 'create';

  try {
    const nextFeedback = await memberApi.getActivityFeedback(targetActivityId);

    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    if (!nextFeedback) {
      feedback.value = null;
      resetDraft();
      mode.value = 'create';
      return;
    }

    feedback.value = nextFeedback;

    if (nextFeedback.reviewStatus === 'rejected') {
      mode.value = 'resubmit';
      resetDraft();
      return;
    }

    mode.value = 'blocked';
  } catch (error) {
    if (requestId !== latestRequestId || activityId.value !== targetActivityId) {
      return;
    }

    if (error?.status === 404) {
      feedback.value = null;
      resetDraft();
      mode.value = 'create';
      return;
    }

    errorMessage.value = error.message;
    feedback.value = null;
    mode.value = 'error';
    resetDraft();
  } finally {
    if (requestId === latestRequestId && activityId.value === targetActivityId) {
      loading.value = false;
    }
  }
}

function handleRetry() {
  loadFeedback();
}

async function handleSubmit() {
  const targetActivityId = activityId.value;

  if (!targetActivityId || submitting.value || isBlocked.value) {
    return;
  }

  const trimmedContent = content.value.trim();

  if (!trimmedContent) {
    errorMessage.value = '请先填写反馈内容。';
    return;
  }

  submitting.value = true;
  errorMessage.value = '';

  const targetDetailPath = `/activities/${targetActivityId}/feedback`;
  const submitRequestId = ++latestSubmitRequestId;

  try {
    const uploadedImages = await uploadSelectedImages();
    const payload = {
      content: trimmedContent,
      imageFileIds: uploadedImages.map((item) => item.fileId),
      videoFileIds: []
    };

    if (isResubmit.value) {
      await memberApi.resubmitActivityFeedback(targetActivityId, payload);
    } else {
      await memberApi.submitActivityFeedback(targetActivityId, payload);
    }

    if (submitRequestId === latestSubmitRequestId) {
      await router.push(targetDetailPath);
    }
  } catch (error) {
    if (submitRequestId === latestSubmitRequestId && activityId.value === targetActivityId) {
      errorMessage.value = error.message;
    }
  } finally {
    if (submitRequestId === latestSubmitRequestId && activityId.value === targetActivityId) {
      submitting.value = false;
    }
  }
}

onMounted(loadFeedback);
watch(activityId, (nextActivityId, previousActivityId) => {
  latestSubmitRequestId += 1;
  submitting.value = false;
  errorMessage.value = '';

  if (nextActivityId && nextActivityId !== previousActivityId) {
    loadFeedback(nextActivityId);
  }
});
</script>

<style scoped>
.feedback-write__error {
  margin: 0;
  color: #b91c1c;
}

.feedback-write__form {
  display: grid;
  gap: 0.75rem;
}

.feedback-write__panel {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.feedback-write__row,
.feedback-write__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.feedback-write__row {
  color: #475569;
}

.feedback-write__field {
  display: grid;
  gap: 0.5rem;
  color: #0f172a;
  font-weight: 700;
}

.feedback-write__textarea {
  min-height: 8.5rem;
  resize: vertical;
  border: 1px solid #cbd5e1;
  border-radius: 0.9rem;
  padding: 0.85rem 0.95rem;
  font: inherit;
  line-height: 1.65;
  color: #0f172a;
  background: #f8fafc;
}

.feedback-write__textarea:focus {
  outline: 2px solid rgba(15, 23, 42, 0.2);
  outline-offset: 1px;
}

.feedback-write__section-title {
  margin: 0;
  color: #0f172a;
  font-size: 1rem;
}

.feedback-write__section-count {
  color: #64748b;
  font-size: 0.9rem;
}

.feedback-write__upload {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.85rem 0.9rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.9rem;
  background: #f8fafc;
  color: #334155;
}

.feedback-write__file-input {
  width: 100%;
}

.feedback-write__preview-grid {
  display: grid;
  gap: 0.75rem;
}

.feedback-write__preview {
  display: grid;
  grid-template-columns: 5rem 1fr auto;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.9rem;
  background: #f8fafc;
}

.feedback-write__preview-image {
  width: 5rem;
  height: 5rem;
  border-radius: 0.75rem;
  object-fit: cover;
  background: #e2e8f0;
}

.feedback-write__preview-meta {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
  color: #0f172a;
}

.feedback-write__preview-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.feedback-write__preview-meta small {
  color: #64748b;
}

.feedback-write__remove {
  border: 0;
  border-radius: 0.7rem;
  padding: 0.5rem 0.7rem;
  font: inherit;
  color: #b91c1c;
  background: #fee2e2;
}

.feedback-write__hint {
  margin: 0;
  color: #64748b;
  line-height: 1.6;
}

.feedback-write__hint--danger {
  color: #b91c1c;
}

.feedback-write__submit,
.feedback-write__detail-link,
.feedback-write__retry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 0.9rem;
  padding: 0.85rem 1rem;
  font: inherit;
  font-weight: 700;
  text-decoration: none;
}

.feedback-write__submit {
  border: 0;
  background: #0f172a;
  color: #ffffff;
}

.feedback-write__submit:disabled {
  opacity: 0.7;
}

.feedback-write__detail-link {
  background: #0f172a;
  color: #ffffff;
}

.feedback-write__retry {
  background: #0f172a;
  color: #ffffff;
}

@media (max-width: 420px) {
  .feedback-write__preview {
    grid-template-columns: 4.25rem 1fr;
  }

  .feedback-write__preview-image {
    width: 4.25rem;
    height: 4.25rem;
  }

  .feedback-write__remove {
    grid-column: 2;
    justify-self: start;
  }
}
</style>
