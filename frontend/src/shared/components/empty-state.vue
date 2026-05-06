<template>
  <section class="empty-state">
    <div
      class="empty-state__icon"
      aria-hidden="true"
    >
      <slot name="icon">
        ∅
      </slot>
    </div>

    <div class="empty-state__content">
      <h2
        v-if="title"
        class="empty-state__title"
      >
        {{ title }}
      </h2>
      <p
        v-if="description"
        class="empty-state__description"
      >
        {{ description }}
      </p>
      <slot name="actions" />
    </div>
  </section>
</template>

<script setup>
defineProps({
  description: {
    type: String,
    default: ''
  },
  title: {
    type: String,
    default: ''
  }
});
</script>

<style scoped>
.empty-state {
  display: grid;
  gap: 0.9rem;
  justify-items: center;
  padding: 1.5rem 1.25rem;
  border-radius: 1.25rem;
  background: #ffffff;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
  text-align: center;
}

.empty-state__icon {
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: 999px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 1.25rem;
  font-weight: 700;
}

.empty-state__content {
  display: grid;
  gap: 0.4rem;
}

.empty-state__title {
  margin: 0;
  color: #0f172a;
  font-size: 1.05rem;
}

.empty-state__description {
  margin: 0;
  color: #64748b;
  font-size: 0.92rem;
  line-height: 1.55;
}
</style>
