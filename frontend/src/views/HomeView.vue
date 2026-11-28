<template>
  <section>
    <h1>Hola, {{ auth.displayName }}</h1>
    <p>El cuadro de mando llegará en la siguiente fase.</p>
  </section>
</template>

<script setup>
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>
