<template>
  <div class="layout">
    <header>
      <Toolbar class="layout__toolbar">
        <template #start>
          <span class="layout__brand">ADA · Gestión de NC</span>
        </template>
        <template #end>
          <div class="layout__user">
            <span class="layout__name">{{ auth.displayName }}</span>
            <Button
              label="Cerrar sesión"
              icon="pi pi-sign-out"
              severity="secondary"
              text
              @click="logout"
            />
          </div>
        </template>
      </Toolbar>
    </header>
    <main class="layout__main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Toolbar from 'primevue/toolbar'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()

async function logout() {
  auth.clearSession()
  await router.push({ name: 'login' })
}
</script>

<style scoped>
.layout__toolbar {
  border-radius: 0;
  border-width: 0;
  gap: var(--app-space-3);
}
/* El contenedor derecho del Toolbar no encoge por defecto: sin esto, un nombre largo
   desborda en vez de recortarse con puntos suspensivos. */
.layout__toolbar :deep(.p-toolbar-end) {
  min-width: 0;
  max-width: 100%;
}
.layout__brand {
  font-weight: 600;
  white-space: nowrap;
}
.layout__user {
  display: flex;
  align-items: center;
  gap: var(--app-space-2);
  min-width: 0;
}
.layout__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.layout__main {
  padding: var(--app-space-5);
}
@media (max-width: 47.99rem) {
  .layout__main {
    padding: var(--app-space-4);
  }
  .layout__user :deep(.p-button-label) {
    display: none;
  }
}
</style>
