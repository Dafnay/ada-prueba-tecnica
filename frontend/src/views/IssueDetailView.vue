<template>
  <section class="issue-detail">
    <h1 class="issue-detail__title">
      NC {{ id }}
    </h1>
    <router-link :to="{ name: 'home' }">
      Volver al cuadro de mando
    </router-link>
  </section>
</template>

<script setup>
defineProps({
  id: { type: String, required: true }
})
</script>

<style scoped>
.issue-detail {
  display: grid;
  gap: var(--app-space-4);
  justify-items: start;
}
.issue-detail__title {
  margin: 0;
}
</style>
