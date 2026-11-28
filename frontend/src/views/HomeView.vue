<template>
  <main class="home">
    <h1>Hola, {{ auth.displayName }}</h1>
    <p>El cuadro de mando llegará en la siguiente fase.</p>
  </main>
</template>

<script setup>
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>

<style scoped>
.home {
  padding: var(--app-space-5);
}
</style>
