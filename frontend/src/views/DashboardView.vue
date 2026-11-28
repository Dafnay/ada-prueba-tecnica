<template>
  <section
    class="dashboard"
    aria-labelledby="dashboard-title"
    :aria-busy="loading ? 'true' : undefined"
  >
    <h1
      id="dashboard-title"
      class="dashboard__title"
    >
      Cuadro de mando
    </h1>

    <ProgressSpinner
      v-if="loading"
      class="dashboard__spinner"
      aria-label="Cargando el cuadro de mando"
    />

    <div
      v-else-if="error"
      class="dashboard__error"
    >
      <Message severity="error">
        {{ error }}
      </Message>
      <Button
        label="Reintentar"
        icon="pi pi-refresh"
        severity="secondary"
        @click="load"
      />
    </div>

    <ul
      v-else-if="data"
      class="dashboard__kpis"
    >
      <li
        v-for="card in cards"
        :key="card.label"
        class="kpi"
      >
        <p class="kpi__label">
          {{ card.label }}
        </p>
        <p class="kpi__value">
          {{ card.value }}
        </p>
        <p
          v-if="card.detail"
          class="kpi__detail"
        >
          {{ card.detail }}
        </p>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import { getErrorMessage } from '../api/errors'
import { loadDashboard } from '../dashboard/loadDashboard'
import { formatDecimal, formatPercent, plural } from '../dashboard/format'

const NO_DATA = '—'

const loading = ref(true)
const error = ref('')
const data = ref(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await loadDashboard()
  } catch (loadError) {
    error.value = getErrorMessage(loadError)
  } finally {
    loading.value = false
  }
}

const cards = computed(() => {
  const kpis = data.value.kpis
  return [
    {
      label: 'Pendientes',
      value: String(kpis.pending),
      detail: `${plural(kpis.open, 'abierta', 'abiertas')} · ${kpis.inProgress} en curso`
    },
    {
      label: 'Vencidas',
      value: String(kpis.overdue),
      detail:
        kpis.pending > 0 ? `${formatPercent(kpis.overdue / kpis.pending)} de las pendientes` : NO_DATA
    },
    { label: 'Críticas y altas pendientes', value: String(kpis.criticalOrHighPending) },
    { label: 'Vencen en 7 días', value: String(kpis.dueSoon) },
    {
      label: 'Cerradas en plazo',
      value: formatPercent(kpis.closedOnTimeRate),
      detail: `de ${plural(kpis.closed, 'cerrada', 'cerradas')}`
    },
    {
      label: 'Días medios hasta el cierre',
      value: kpis.avgDaysToClose === null ? NO_DATA : formatDecimal(kpis.avgDaysToClose)
    }
  ]
})

onMounted(load)
</script>

<style scoped>
.dashboard {
  display: grid;
  gap: var(--app-space-5);
}
.dashboard__title {
  margin: 0;
}
.dashboard__spinner {
  justify-self: center;
}
.dashboard__error {
  display: grid;
  gap: var(--app-space-3);
  justify-items: start;
}
.dashboard__kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--app-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.kpi {
  display: grid;
  gap: var(--app-space-1);
  padding: var(--app-space-4);
  border: var(--app-border-width) solid var(--p-content-border-color);
  border-radius: var(--app-radius);
  background: var(--p-content-background);
}
.kpi__label,
.kpi__value,
.kpi__detail {
  margin: 0;
}
.kpi__label {
  color: var(--p-text-muted-color);
}
.kpi__value {
  font-size: var(--app-font-size-xl);
  font-weight: 700;
}
.kpi__detail {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
}
@media (max-width: 63.99rem) {
  .dashboard__kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 47.99rem) {
  .dashboard__kpis {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
