<template>
  <section class="mobile-page">
    <header
      v-if="hasHeader"
      class="mobile-page__header"
    >
      <slot name="header">
        <p
          v-if="eyebrow"
          class="mobile-page__eyebrow"
        >
          {{ eyebrow }}
        </p>
        <h1
          v-if="title"
          class="mobile-page__title"
        >
          {{ title }}
        </h1>
        <p
          v-if="subtitle"
          class="mobile-page__subtitle"
        >
          {{ subtitle }}
        </p>
      </slot>
    </header>

    <div class="mobile-page__body">
      <slot />
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  eyebrow: {
    type: String,
    default: ''
  },
  subtitle: {
    type: String,
    default: ''
  },
  title: {
    type: String,
    default: ''
  }
});

const hasHeader = computed(() => Boolean(props.eyebrow || props.subtitle || props.title));
</script>

<style scoped>
.mobile-page {
  display: grid;
  gap: 1rem;
}

.mobile-page__header {
  display: grid;
  gap: 0.35rem;
}

.mobile-page__eyebrow {
  margin: 0;
  color: #64748b;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.mobile-page__title {
  margin: 0;
  color: #0f172a;
  font-size: 1.35rem;
  line-height: 1.2;
}

.mobile-page__subtitle {
  margin: 0;
  color: #64748b;
  font-size: 0.95rem;
  line-height: 1.5;
}

.mobile-page__body {
  display: grid;
  gap: 0.75rem;
}
</style>
