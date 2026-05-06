<template>
  <MobilePage
    eyebrow="Activity Signin"
    :subtitle="detail?.summary ?? '通过相机扫码或手动输入签到码。'"
    title="扫码签到"
  >
    <p
      v-if="errorMessage"
      class="member-signin-scan-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-if="!detail"
      description="活动详情加载中，请稍后。"
      title="正在加载"
    />

    <template v-else>
      <section class="member-signin-scan-page__panel">
        <div class="member-signin-scan-page__row">
          <span>活动时间</span>
          <strong>{{ formatDateTime(detail.startAt) }}</strong>
        </div>
        <div class="member-signin-scan-page__row">
          <span>活动地点</span>
          <strong>{{ detail.location }}</strong>
        </div>
      </section>

      <section class="member-signin-scan-page__scanner">
        <video
          ref="videoRef"
          class="member-signin-scan-page__video"
          muted
          playsinline
        />
        <button
          class="member-signin-scan-page__primary"
          :disabled="isStartingScan || isSigningIn"
          type="button"
          @click="startScan"
        >
          {{ isStartingScan ? '启动中...' : '开始扫码' }}
        </button>
        <p class="member-signin-scan-page__hint">
          {{ scannerHint }}
        </p>
      </section>

      <section class="member-signin-scan-page__manual">
        <label
          class="member-signin-scan-page__label"
          for="member-signin-scan-qrcode"
        >
          手动输入签到码
        </label>
        <input
          id="member-signin-scan-qrcode"
          v-model="qrCode"
          class="member-signin-scan-page__input"
          name="qrCode"
          placeholder="请输入签到码"
          type="text"
        >
        <button
          class="member-signin-scan-page__primary"
          :disabled="isSigningIn"
          type="button"
          @click="submitSigninCode"
        >
          {{ isSigningIn ? '提交中...' : '提交签到' }}
        </button>
      </section>
    </template>
  </MobilePage>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { createMemberApi } from '../../../api/member.js';
import { useRouter } from '../../../router/index.js';
import EmptyState from '../../../shared/components/empty-state.vue';
import MobilePage from '../../../shared/components/mobile-page.vue';
import { session } from '../../../shared/stores/session.js';
import { formatDateTime } from '../../../shared/utils/format.js';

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

const activityId = computed(() => props.route?.params?.activityId);
const detail = ref(null);
const errorMessage = ref('');
const qrCode = ref('');
const isSigningIn = ref(false);
const isStartingScan = ref(false);
const defaultScannerHint = '优先使用相机扫码，不支持时可直接输入签到码。';
const scannerHint = ref(defaultScannerHint);
const videoRef = ref(null);
let latestDetailRequestId = 0;
let mediaStream = null;
let scanTimer = null;
let unsubscribeSession = null;

function resolveErrorMessage(error, fallback = '签到失败') {
  if (typeof error?.details === 'string' && error.details.trim()) {
    return error.details.trim();
  }

  if (error?.details?.message) {
    return error.details.message;
  }

  if (error?.body?.message) {
    return error.body.message;
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

function buildSigninResultPath(status, message, pointsGranted) {
  const query = new URLSearchParams();
  query.set('status', status);

  if (message) {
    query.set('message', message);
  }

  if (pointsGranted !== undefined && pointsGranted !== null && pointsGranted !== '') {
    query.set('pointsGranted', String(pointsGranted));
  }

  return `/activities/${activityId.value}/signin-result?${query.toString()}`;
}

function stopScanLoop() {
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }
}

function stopMediaStream() {
  if (!mediaStream) {
    return;
  }

  for (const track of mediaStream.getTracks()) {
    track.stop();
  }

  mediaStream = null;
}

function resetScanState() {
  stopScanLoop();
  stopMediaStream();
  qrCode.value = '';
  isSigningIn.value = false;
  isStartingScan.value = false;
  scannerHint.value = defaultScannerHint;
  errorMessage.value = '';
}

async function loadDetail(targetActivityId = activityId.value) {
  if (!targetActivityId) {
    detail.value = null;
    errorMessage.value = '';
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

async function submitSigninCode(submittedCode = qrCode.value.trim()) {
  if (!activityId.value || !submittedCode || isSigningIn.value) {
    return;
  }

  isSigningIn.value = true;
  errorMessage.value = '';

  try {
    const response = await memberApi.signinActivity(activityId.value, {
      qrCode: submittedCode
    });

    stopScanLoop();
    stopMediaStream();
    qrCode.value = '';

    await router.push(
      buildSigninResultPath('success', '签到成功', response?.pointsGranted ?? 0)
    );
  } catch (error) {
    const message = resolveErrorMessage(error);
    await router.push(buildSigninResultPath('error', message));
  } finally {
    isSigningIn.value = false;
  }
}

async function detectLoop(detector) {
  if (!videoRef.value || isSigningIn.value) {
    return;
  }

  try {
    const results = await detector.detect(videoRef.value);
    const rawValue = results?.[0]?.rawValue?.trim();

    if (rawValue) {
      scannerHint.value = '已识别签到码，正在提交。';
      await submitSigninCode(rawValue);
      return;
    }
  } catch {
    scannerHint.value = '扫码识别失败，可改用手动输入签到码。';
  }

  scanTimer = setTimeout(() => {
    void detectLoop(detector);
  }, 300);
}

async function startScan() {
  if (isStartingScan.value || isSigningIn.value) {
    return;
  }

  if (typeof window === 'undefined' || typeof window.BarcodeDetector !== 'function') {
    scannerHint.value = '当前环境不支持相机扫码，请改用手动输入签到码。';
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    scannerHint.value = '当前环境无法访问相机，请改用手动输入签到码。';
    return;
  }

  isStartingScan.value = true;
  errorMessage.value = '';

  try {
    const detector = new window.BarcodeDetector({
      formats: ['qr_code']
    });
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: 'environment'
      }
    });

    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream;
      await videoRef.value.play();
    }

    scannerHint.value = '相机已启动，请将签到码置于取景框内。';
    void detectLoop(detector);
  } catch {
    stopMediaStream();
    scannerHint.value = '相机启动失败，请改用手动输入签到码。';
  } finally {
    isStartingScan.value = false;
  }
}

onMounted(() => {
  void loadDetail();
  unsubscribeSession = session.subscribe(() => {
    detail.value = null;
    resetScanState();
    void loadDetail();
  });
});

watch(activityId, (nextActivityId, previousActivityId) => {
  if (nextActivityId && nextActivityId !== previousActivityId) {
    detail.value = null;
    resetScanState();
    void loadDetail(nextActivityId);
  }
});

onBeforeUnmount(() => {
  unsubscribeSession?.();
  unsubscribeSession = null;
  stopScanLoop();
  stopMediaStream();
});
</script>

<style scoped>
.member-signin-scan-page__panel,
.member-signin-scan-page__scanner,
.member-signin-scan-page__manual {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.member-signin-scan-page__row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  color: #0f172a;
}

.member-signin-scan-page__video {
  width: 100%;
  min-height: 12rem;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  object-fit: cover;
}

.member-signin-scan-page__hint,
.member-signin-scan-page__error,
.member-signin-scan-page__label {
  margin: 0;
}

.member-signin-scan-page__hint {
  color: #64748b;
}

.member-signin-scan-page__error {
  color: #b91c1c;
}

.member-signin-scan-page__input {
  border: 1px solid #cbd5e1;
  border-radius: 0.8rem;
  padding: 0.75rem 0.85rem;
  font: inherit;
}

.member-signin-scan-page__primary {
  border: 0;
  border-radius: 999px;
  background: #0f172a;
  color: #ffffff;
  padding: 0.75rem 1rem;
  font: inherit;
}

.member-signin-scan-page__primary:disabled {
  opacity: 0.6;
}
</style>
