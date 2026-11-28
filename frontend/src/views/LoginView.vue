<template>
  <main class="login">
    <Card class="login__card">
      <template #title>
        <h1 class="login__title">
          ADA / Preverisk
        </h1>
      </template>
      <template #subtitle>
        Gestión de no conformidades
      </template>
      <template #content>
        <form
          class="login__form"
          novalidate
          @submit.prevent="submit"
        >
          <div class="login__field">
            <label for="username">Usuario</label>
            <InputText
              id="username"
              v-model="username"
              autocomplete="username"
              fluid
            />
          </div>
          <div class="login__field">
            <label for="password">Contraseña</label>
            <InputText
              id="password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              fluid
            />
          </div>
          <Button
            type="submit"
            label="Entrar"
            :loading="submitting"
            fluid
          />
        </form>
      </template>
    </Card>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import { safeRedirect } from '../router/redirect'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const username = ref('')
const password = ref('')
const submitting = ref(false)

async function submit() {
  submitting.value = true
  try {
    await auth.login(username.value.trim(), password.value)
    await router.push(safeRedirect(route.query.redirect))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--app-space-5);
}
.login__card {
  width: 100%;
  max-width: var(--app-width-narrow);
}
.login__title {
  margin: 0;
  font-size: inherit;
}
.login__form {
  display: grid;
  gap: var(--app-space-4);
}
.login__field {
  display: grid;
  gap: var(--app-space-2);
}
</style>
