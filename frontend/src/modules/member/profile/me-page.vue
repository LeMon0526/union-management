<template>
  <MobilePage
    eyebrow="Member Profile"
    subtitle="这里会展示我的身份、报名记录和个人信息。"
    title="我的"
  >
    <section class="me-page__identity">
      <p class="me-page__label">
        当前身份
      </p>
      <p class="me-page__name">
        {{ currentUser?.name }}
      </p>
      <p class="me-page__meta">
        {{ currentUser?.isAdmin ? '管理员' : '普通成员' }}
      </p>
    </section>

    <label class="me-page__switch">
      <span>切换身份</span>
      <select
        :value="selectedUserId"
        @change="handleSwitch"
      >
        <option
          v-for="user in users"
          :key="user.userId"
          :value="user.userId"
        >
          {{ user.name }}
        </option>
      </select>
    </label>

    <div
      v-if="currentUser?.isAdmin"
      class="me-page__admin-links"
    >
      <RouterLink
        class="me-page__admin-entry"
        to="/admin/activities"
      >
        活动管理
      </RouterLink>
      <RouterLink
        class="me-page__admin-entry"
        to="/admin/rewards"
      >
        奖品管理
      </RouterLink>
      <RouterLink
        class="me-page__admin-entry"
        to="/admin/reward-redemptions"
      >
        兑换管理
      </RouterLink>
      <RouterLink
        class="me-page__admin-entry"
        to="/admin/points/rules"
      >
        积分规则
      </RouterLink>
      <RouterLink
        class="me-page__admin-entry"
        to="/admin/points/ledger"
      >
        积分流水
      </RouterLink>
    </div>
  </MobilePage>
</template>

<script setup>
import { computed } from 'vue';

import { RouterLink } from '../../../router/index.js';
import MobilePage from '../../../shared/components/mobile-page.vue';

const props = defineProps({
  session: {
    type: Object,
    required: true
  }
});

const users = computed(() => props.session.users ?? []);
const currentUser = computed(() => props.session.currentUser.value ?? null);
const selectedUserId = computed(() => props.session.selectedUserId.value);

function handleSwitch(event) {
  props.session.setUserId(event.target.value);
}
</script>

<style scoped>
.me-page__identity,
.me-page__switch,
.me-page__admin-links,
.me-page__admin-entry {
  display: grid;
  gap: 0.4rem;
  padding: 1rem;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.me-page__label,
.me-page__meta {
  margin: 0;
  color: #64748b;
  font-size: 0.92rem;
}

.me-page__name {
  margin: 0;
  color: #0f172a;
  font-size: 1.1rem;
  font-weight: 700;
}

.me-page__switch {
  color: #0f172a;
}

.me-page__switch select {
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.7rem 0.85rem;
  font: inherit;
}

.me-page__admin-entry {
  color: #ffffff;
  background: linear-gradient(135deg, #0f172a, #2563eb);
  text-decoration: none;
}

.me-page__admin-links {
  gap: 0.75rem;
}
</style>
