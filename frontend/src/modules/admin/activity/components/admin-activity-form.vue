<template>
  <form
    class="admin-activity-form"
    @submit.prevent="handleSubmit"
  >
    <label class="admin-activity-form__field">
      <span>活动标题</span>
      <input
        v-model="form.title"
        name="title"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>活动摘要</span>
      <textarea
        v-model="form.summary"
        name="summary"
        rows="3"
      />
    </label>

    <label class="admin-activity-form__field">
      <span>活动内容</span>
      <textarea
        v-model="form.content"
        name="content"
        rows="4"
      />
    </label>

    <label class="admin-activity-form__field">
      <span>活动地点</span>
      <input
        v-model="form.location"
        name="location"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>封面文件 ID</span>
      <input
        v-model="form.coverFileId"
        name="coverFileId"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>图集文件 ID</span>
      <input
        v-model="form.galleryFileIds"
        name="galleryFileIds"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>活动开始时间</span>
      <input
        v-model="form.startAt"
        name="startAt"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>活动结束时间</span>
      <input
        v-model="form.endAt"
        name="endAt"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>报名开始时间</span>
      <input
        v-model="form.signupStartAt"
        name="signupStartAt"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>报名结束时间</span>
      <input
        v-model="form.signupEndAt"
        name="signupEndAt"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>人数上限</span>
      <input
        v-model="form.capacity"
        name="capacity"
        type="text"
      >
    </label>

    <fieldset class="admin-activity-form__fieldset">
      <legend>开启反馈</legend>
      <label>
        <input
          v-model="form.feedbackEnabled"
          :value="true"
          name="feedbackEnabled"
          type="radio"
        >
        是
      </label>
      <label>
        <input
          v-model="form.feedbackEnabled"
          :value="false"
          name="feedbackEnabled"
          type="radio"
        >
        否
      </label>
    </fieldset>

    <label class="admin-activity-form__field">
      <span>反馈开始时间</span>
      <input
        v-model="form.feedbackStartAt"
        name="feedbackStartAt"
        type="text"
      >
    </label>

    <label class="admin-activity-form__field">
      <span>反馈结束时间</span>
      <input
        v-model="form.feedbackEndAt"
        name="feedbackEndAt"
        type="text"
      >
    </label>

    <fieldset class="admin-activity-form__fieldset">
      <legend>立即发布</legend>
      <label>
        <input
          v-model="form.publishNow"
          :value="true"
          name="publishNow"
          type="radio"
        >
        是
      </label>
      <label>
        <input
          v-model="form.publishNow"
          :value="false"
          name="publishNow"
          type="radio"
        >
        否
      </label>
    </fieldset>

    <p
      v-if="errorMessage"
      class="admin-activity-form__error"
    >
      {{ errorMessage }}
    </p>

    <button
      class="admin-activity-form__submit"
      type="submit"
      :disabled="loading"
    >
      {{ submitLabel }}
    </button>
  </form>
</template>

<script setup>
import { reactive, watch } from 'vue';

const props = defineProps({
  errorMessage: {
    type: String,
    default: ''
  },
  initialValue: {
    type: Object,
    required: true
  },
  loading: Boolean,
  submitLabel: {
    type: String,
    default: '保存'
  }
});

const emit = defineEmits(['submit']);

const form = reactive({
  title: '',
  summary: '',
  content: '',
  location: '',
  coverFileId: '',
  galleryFileIds: '',
  startAt: '',
  endAt: '',
  signupStartAt: '',
  signupEndAt: '',
  capacity: '',
  feedbackEnabled: true,
  feedbackStartAt: '',
  feedbackEndAt: '',
  publishNow: false
});

watch(
  () => props.initialValue,
  (value) => {
    Object.assign(form, value);
  },
  {
    deep: true,
    immediate: true
  }
);

function handleSubmit() {
  emit('submit', { ...form });
}
</script>

<style scoped>
.admin-activity-form {
  display: grid;
  gap: 0.9rem;
}

.admin-activity-form__field,
.admin-activity-form__fieldset {
  display: grid;
  gap: 0.35rem;
  margin: 0;
}

.admin-activity-form__field input,
.admin-activity-form__field textarea {
  border: 1px solid #cbd5e1;
  border-radius: 0.8rem;
  padding: 0.7rem 0.85rem;
  font: inherit;
  color: #0f172a;
}

.admin-activity-form__fieldset {
  border: 1px solid #e2e8f0;
  border-radius: 0.9rem;
  padding: 0.8rem;
}

.admin-activity-form__fieldset label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.admin-activity-form__error {
  margin: 0;
  color: #b91c1c;
}

.admin-activity-form__submit {
  border: 0;
  border-radius: 999px;
  background: #0f172a;
  color: #ffffff;
  padding: 0.75rem 1rem;
  font: inherit;
}

.admin-activity-form__submit:disabled {
  opacity: 0.6;
}
</style>
