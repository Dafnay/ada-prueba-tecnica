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
          <Message
            v-if="showExpiredNotice"
            severity="warn"
          >
            Tu sesión ha caducado. Vuelve a entrar.
          </Message>
          <div class="login__field">
            <label for="username">Usuario</label>
            <InputText
              id="username"
              ref="usernameInput"
              v-model="username"
              autocomplete="username"
              :invalid="Boolean(errors.username)"
              :aria-describedby="errors.username ? 'username-error' : undefined"
              fluid
            />
            <small
              v-if="errors.username"
              id="username-error"
              class="login__error"
            >{{ errors.username }}</small>
          </div>
          <div class="login__field">
            <label for="password">Contraseña</label>
            <InputText
              id="password"
              ref="passwordInput"
              v-model="password"
              type="password"
              autocomplete="current-password"
              :invalid="Boolean(errors.password)"
              :aria-describedby="errors.password ? 'password-error' : undefined"
              fluid
            />
            <small
              v-if="errors.password"
              id="password-error"
              class="login__error"
            >{{ errors.password }}</small>
          </div>
          <Message
            v-if="apiError"
            severity="error"
          >
            {{ apiError }}
          </Message>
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
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { getErrorMessage } from '../api/errors'
import { safeRedirect } from '../router/redirect'
import { SESSION_EXPIRED_REASON, useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const username = ref('')
const password = ref('')
const submitting = ref(false)
const apiError = ref('')
const errors = reactive({ username: '', password: '' })
const showExpiredNotice = ref(route.query.reason === SESSION_EXPIRED_REASON)
const usernameInput = ref(null)
const passwordInput = ref(null)

function validate() {
  errors.username = username.value.trim() ? '' : 'Introduce tu usuario'
  errors.password = password.value ? '' : 'Introduce tu contraseña'
  return !errors.username && !errors.password
}

function focusFirstError() {
  const input = errors.username ? usernameInput.value : passwordInput.value
  input?.$el?.focus()
}

async function submit() {
  if (submitting.value) return
  showExpiredNotice.value = false
  apiError.value = ''
  if (!validate()) {
    focusFirstError()
    return
  }
  submitting.value = true
  try {
    await auth.login(username.value.trim(), password.value)
    await router.push(safeRedirect(route.query.redirect))
  } catch (error) {
    apiError.value = getErrorMessage(error)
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
.login__error {
  color: var(--p-red-700);
}
</style>
