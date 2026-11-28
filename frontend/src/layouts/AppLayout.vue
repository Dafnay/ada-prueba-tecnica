<template>
  <div class="layout">
    <header>
      <Toolbar class="layout__toolbar">
        <template #start>
          <span class="layout__brand">ADA · Gestión de NC</span>
        </template>
        <template #end>
          <div class="layout__user">
            <Avatar
              v-if="initials"
              class="layout__avatar"
              :label="initials"
              shape="circle"
              aria-hidden="true"
            />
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
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Toolbar from 'primevue/toolbar'
import { useAuthStore } from '../stores/auth'
import { getInitials } from './initials'

const auth = useAuthStore()
const router = useRouter()
const initials = computed(() => getInitials(auth.displayName))

async function logout() {
  auth.clearSession()
  await router.push({ name: 'login' })
}
</script>

<style scoped>
/* Una sola línea: el Toolbar de PrimeVue pasa a dos líneas lo que no cabe; aquí el nombre se
   recorta (escritorio) o se cambia por las iniciales (móvil). */
.layout__toolbar {
  border-radius: 0;
  border-width: 0;
  flex-wrap: nowrap;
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
/* Si falta sitio se recorta el nombre, no el botón: sin esto, en un escritorio estrecho y con
   un nombre largo, "Cerrar sesión" se partía en dos líneas. */
.layout__user :deep(.p-button) {
  flex-shrink: 0;
}
.layout__avatar {
  display: none;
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
  .layout__avatar {
    display: inline-flex;
  }
  /* El nombre queda oculto solo a la vista: los lectores de pantalla lo siguen leyendo. Se
     saca del flujo para que no deje hueco, y su caja (que el recorte no encoge) no pasa del
     ancho de .layout__user, para que no desborde la página. */
  .layout__user {
    position: relative;
  }
  .layout__name {
    position: absolute;
    max-width: 100%;
    clip-path: inset(50%);
  }
}
</style>
