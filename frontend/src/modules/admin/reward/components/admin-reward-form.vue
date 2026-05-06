<template>
  <form
    class="admin-reward-form"
    @submit.prevent="handleSubmit"
  >
    <label class="admin-reward-form__field">
      <span>奖品名称</span>
      <input
        v-model="form.name"
        name="name"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>奖品描述</span>
      <textarea
        v-model="form.description"
        name="description"
        rows="4"
      />
    </label>

    <label class="admin-reward-form__field">
      <span>奖品等级</span>
      <input
        v-model="form.level"
        name="level"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>所需积分</span>
      <input
        v-model="form.pointsCost"
        :disabled="disablePointsCost"
        name="pointsCost"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>总库存</span>
      <input
        v-model="form.stock"
        name="stock"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>封面文件 ID</span>
      <input
        v-model="form.coverFileId"
        name="coverFileId"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>图集文件 ID</span>
      <input
        v-model="form.galleryFileIds"
        name="galleryFileIds"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>兑换开始时间</span>
      <input
        v-model="form.exchangeStartAt"
        name="exchangeStartAt"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>兑换结束时间</span>
      <input
        v-model="form.exchangeEndAt"
        name="exchangeEndAt"
        type="text"
      >
    </label>

    <label class="admin-reward-form__field">
      <span>状态</span>
      <select
        v-model="form.status"
        name="status"
      >
        <option value="enabled">
          enabled
        </option>
        <option value="disabled">
          disabled
        </option>
      </select>
    </label>

    <label class="admin-reward-form__field">
      <span>排序</span>
      <input
        v-model="form.sort"
        name="sort"
        type="text"
      >
    </label>

    <p
      v-if="errorMessage"
      class="admin-reward-form__error"
    >
      {{ errorMessage }}
    </p>

    <button
      class="admin-reward-form__submit"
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
  disablePointsCost: Boolean,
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
  name: '',
  description: '',
  level: '',
  pointsCost: '',
  stock: '',
  coverFileId: '',
  galleryFileIds: '',
  exchangeStartAt: '',
  exchangeEndAt: '',
  status: 'enabled',
  sort: ''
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
.admin-reward-form {
  display: grid;
  gap: 0.9rem;
}

.admin-reward-form__field {
  display: grid;
  gap: 0.35rem;
}

.admin-reward-form__field input,
.admin-reward-form__field textarea,
.admin-reward-form__field select {
  border: 1px solid #cbd5e1;
  border-radius: 0.8rem;
  padding: 0.7rem 0.85rem;
  font: inherit;
  color: #0f172a;
  background: #ffffff;
}

.admin-reward-form__field input:disabled {
  background: #f8fafc;
  color: #64748b;
}

.admin-reward-form__error {
  margin: 0;
  color: #b91c1c;
}

.admin-reward-form__submit {
  border: 0;
  border-radius: 999px;
  background: #0f172a;
  color: #ffffff;
  padding: 0.75rem 1rem;
  font: inherit;
}

.admin-reward-form__submit:disabled {
  opacity: 0.6;
}
</style>
