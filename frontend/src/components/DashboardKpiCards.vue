<template>
  <section
    class="dashboard__summary"
    aria-labelledby="summary-title"
  >
    <h2
      id="summary-title"
      class="dashboard__subtitle"
    >
      Cifras clave
    </h2>
    <ul class="dashboard__kpis">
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
import { computed } from 'vue'
import { formatDecimal, formatPercent, plural } from '../dashboard/format'

const props = defineProps({
  kpis: { type: Object, required: true }
})

const NO_DATA = '—'

const cards = computed(() => {
  const kpis = props.kpis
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
</script>

<style scoped>
.dashboard__summary {
  display: grid;
  gap: var(--app-space-3);
}
.dashboard__subtitle {
  margin: 0;
}
.dashboard__kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--app-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Las tarjetas comparten las filas de la cuadrícula (etiqueta, cifra y detalle): así las cifras
   quedan a la misma altura aunque una etiqueta ocupe dos líneas o una tarjeta no tenga detalle. */
.kpi {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  align-content: start;
  row-gap: var(--app-space-1);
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
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 47.99rem) {
  .dashboard__kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
