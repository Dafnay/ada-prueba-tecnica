<template>
  <main class="login">
    <Card class="login__card">
      <template #title>
        ADA / Preverisk
      </template>
      <template #subtitle>
        Gestión de no conformidades (prueba técnica)
      </template>
      <template #content>
        <p class="hint">
          Esqueleto de partida. El login real, el dashboard y el resto de pantallas son parte del ejercicio.
        </p>
        <!-- TODO: formulario de login (usuario/contraseña) contra POST /api/auth/login -->
        <div class="todo">
          <i
            class="pi pi-lock"
            aria-hidden="true"
          />
          <span>TODO: implementar el formulario de login</span>
        </div>
      </template>
    </Card>
  </main>
</template>

<script setup>
import Card from 'primevue/card'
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
.hint {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
  margin-top: 0;
}
.todo {
  display: flex;
  gap: var(--app-space-3);
  align-items: center;
  padding: var(--app-space-3) var(--app-space-4);
  border: var(--app-border-width) dashed var(--p-surface-400);
  border-radius: var(--app-radius);
  background: var(--p-surface-50);
  color: var(--p-surface-700);
}
</style>
