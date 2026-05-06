<template>
  <MobilePage
    eyebrow="Admin Points"
    subtitle="查看并维护平台默认积分规则。"
    title="积分规则"
  >
    <p
      v-if="loading"
      class="admin-points-rules-page__loading"
    >
      加载中
    </p>

    <p
      v-else-if="errorMessage"
      class="admin-points-rules-page__error"
    >
      {{ errorMessage }}
    </p>

    <EmptyState
      v-else-if="!ruleForms.length"
      description="当前没有积分规则。"
      title="暂无积分规则"
    />

    <section
      v-for="rule in ruleForms"
      v-else
      :key="rule.ruleCode"
      class="admin-points-rule-card"
      :data-testid="`points-rule-card-${rule.ruleCode}`"
    >
      <div class="admin-points-rule-card__header">
        <div>
          <h2 class="admin-points-rule-card__title">
            {{ rule.ruleName }}
          </h2>
          <p class="admin-points-rule-card__code">
            {{ rule.ruleCode }}
          </p>
        </div>

        <button
          class="admin-points-rule-card__save"
          data-testid="save-rule-button"
          type="button"
          :disabled="rule.saving"
          @click="handleSave(rule.ruleCode)"
        >
          {{ rule.saving ? '保存中' : '保存' }}
        </button>
      </div>

      <label class="admin-points-rule-card__field">
        <span>积分值</span>
        <input
          v-model="rule.points"
          class="admin-points-rule-card__input"
          data-testid="points-input"
          inputmode="numeric"
          type="number"
        >
      </label>

      <label class="admin-points-rule-card__field">
        <span>每日上限</span>
        <input
          v-model="rule.dailyLimit"
          class="admin-points-rule-card__input"
          data-testid="daily-limit-input"
          inputmode="numeric"
          type="number"
        >
      </label>

      <label class="admin-points-rule-card__field">
        <span>状态</span>
        <select
          v-model="rule.status"
          class="admin-points-rule-card__input"
        >
          <option value="enabled">
            enabled
          </option>
          <option value="disabled">
            disabled
          </option>
        </select>
      </label>

      <label class="admin-points-rule-card__field">
        <span>生效开始</span>
        <input
          v-model="rule.effectiveFrom"
          class="admin-points-rule-card__input"
          type="text"
        >
      </label>

      <label class="admin-points-rule-card__field">
        <span>生效结束</span>
        <input
          v-model="rule.effectiveTo"
          class="admin-points-rule-card__input"
          type="text"
        >
      </label>

      <p
        v-if="rule.errorMessage"
        class="admin-points-rule-card__error"
      >
        {{ rule.errorMessage }}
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

const adminApi = createAdminApi({
  getUserId: () => session.selectedUserId.value
});

const errorMessage = ref('');
const loading = ref(true);
const ruleForms = ref([]);

function createRuleForm(item) {
  return {
    dailyLimit: item.dailyLimit ?? '',
    effectiveFrom: item.effectiveFrom ?? '',
    effectiveTo: item.effectiveTo ?? '',
    errorMessage: '',
    points: item.points ?? 0,
    ruleCode: item.ruleCode,
    ruleName: item.ruleName,
    saving: false,
    status: item.status ?? 'enabled'
  };
}

async function loadRules() {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.getPointsRules();
    ruleForms.value = (response?.items ?? []).map(createRuleForm);
  } catch (error) {
    errorMessage.value = error.message;
    ruleForms.value = [];
  } finally {
    loading.value = false;
  }
}

async function handleSave(ruleCode) {
  const rule = ruleForms.value.find((item) => item.ruleCode === ruleCode);

  if (!rule) {
    return;
  }

  rule.errorMessage = '';
  const normalizedPoints = Number(rule.points);

  if (rule.points === '' || Number.isNaN(normalizedPoints)) {
    rule.errorMessage = '请输入有效的积分值';
    return;
  }

  rule.saving = true;

  try {
    const updated = await adminApi.updatePointsRule(ruleCode, {
      dailyLimit: rule.dailyLimit === '' ? null : Number(rule.dailyLimit),
      effectiveFrom: rule.effectiveFrom || null,
      effectiveTo: rule.effectiveTo || null,
      points: normalizedPoints,
      status: rule.status
    });

    Object.assign(rule, createRuleForm(updated));
  } catch (error) {
    rule.errorMessage = error.message;
  } finally {
    rule.saving = false;
  }
}

onMounted(loadRules);
</script>

<style scoped>
.admin-points-rules-page__loading,
.admin-points-rules-page__error {
  margin: 0;
}

.admin-points-rules-page__loading {
  color: #64748b;
}

.admin-points-rules-page__error,
.admin-points-rule-card__error {
  color: #b91c1c;
}

.admin-points-rule-card {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.admin-points-rule-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.admin-points-rule-card__title,
.admin-points-rule-card__code,
.admin-points-rule-card__error {
  margin: 0;
}

.admin-points-rule-card__title {
  color: #0f172a;
  font-size: 1.05rem;
}

.admin-points-rule-card__code {
  color: #64748b;
  font-size: 0.88rem;
}

.admin-points-rule-card__field {
  display: grid;
  gap: 0.35rem;
  color: #334155;
  font-size: 0.92rem;
}

.admin-points-rule-card__input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.65rem 0.8rem;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  box-sizing: border-box;
}

.admin-points-rule-card__save {
  border: 0;
  border-radius: 999px;
  padding: 0.55rem 1rem;
  background: #0f172a;
  color: #ffffff;
  font: inherit;
}

.admin-points-rule-card__save:disabled {
  opacity: 0.6;
}
</style>
