<template>
  <div class="app-shell">
    <header class="app-shell__header">
      <div class="app-shell__brand">
        <p class="app-shell__eyebrow">
          Union Management
        </p>
        <h1 class="app-shell__title">
          工会活动管理
        </h1>
      </div>

      <section class="app-shell__session">
        <div class="app-shell__session-copy">
          <p class="app-shell__session-label">
            当前身份
          </p>
          <div class="app-shell__session-row">
            <strong class="app-shell__session-name">{{ currentUser.name }}</strong>
            <StatusBadge :tone="currentUser.isAdmin ? 'success' : 'neutral'">
              {{ currentUser.isAdmin ? '管理员' : '成员' }}
            </StatusBadge>
          </div>
        </div>

        <div
          class="app-shell__session-switcher"
          aria-label="切换身份"
        >
          <button
            v-for="user in session.users"
            :key="user.userId"
            :class="['app-shell__session-button', { 'is-active': user.userId === selectedUserId }]"
            type="button"
            @click="session.setUserId(user.userId)"
          >
            {{ user.name }}
          </button>
        </div>
      </section>
    </header>

    <main class="app-shell__main">
      <RouterView />
    </main>

    <nav
      class="app-shell__nav"
      aria-label="主导航"
    >
      <RouterLink
        class="app-shell__nav-link"
        to="/activities"
      >
        活动
      </RouterLink>
      <RouterLink
        class="app-shell__nav-link"
        to="/my-activities"
      >
        我的活动
      </RouterLink>
      <RouterLink
        class="app-shell__nav-link"
        to="/points"
      >
        积分中心
      </RouterLink>
      <RouterLink
        class="app-shell__nav-link"
        to="/me"
      >
        我的
      </RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { computed } from 'vue';

import { RouterLink, RouterView } from '../router/index.js';
import StatusBadge from '../shared/components/status-badge.vue';
import { session } from '../shared/stores/session.js';

const currentUser = computed(() => session.currentUser.value);
const selectedUserId = computed(() => session.selectedUserId.value);
</script>

<style src="./app-shell.css"></style>
