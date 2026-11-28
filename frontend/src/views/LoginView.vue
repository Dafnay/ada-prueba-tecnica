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
  padding: 1.5rem;
}
.login__card {
  width: min(420px, 100%);
}
.hint {
  color: #64748b;
  font-size: 0.95rem;
  margin-top: 0;
}
.todo {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  padding: 0.9rem 1rem;
  border: 1px dashed #94a3b8;
  border-radius: 8px;
  background: #f8fafc;
  color: #334155;
}
</style>
