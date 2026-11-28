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

    <div
      v-else-if="data"
      class="dashboard__body"
    >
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

      <section
        class="dashboard__attention"
        aria-labelledby="attention-title"
      >
        <h2
          id="attention-title"
          class="dashboard__subtitle"
        >
          Requiere atención
        </h2>
        <DataTable
          :value="data.attention"
          data-key="id"
          size="small"
          paginator
          :rows="10"
          :page-link-size="3"
        >
          <template #empty>
            Ninguna NC vencida
          </template>
          <Column header="NC">
            <template #body="{ data: item }">
              <router-link :to="{ name: 'issue-detail', params: { id: item.id } }">
                {{ item.titulo }}
              </router-link>
              <span class="dashboard__responsable">{{ item.responsable }}</span>
            </template>
          </Column>
          <Column header="Prioridad">
            <template #body="{ data: item }">
              <Tag
                :value="label(PRIORITY_LABELS, item.prioridad)"
                :severity="PRIORITY_SEVERITY[item.prioridad]"
              />
            </template>
          </Column>
          <Column
            header="Retraso"
            body-class="dashboard__nowrap"
          >
            <template #body="{ data: item }">
              {{ plural(item.daysLate, 'día', 'días') }}
            </template>
          </Column>
          <Column
            field="hotelNombre"
            header="Hotel"
            header-class="dashboard__col-wide"
            body-class="dashboard__col-wide"
          />
          <Column
            header="Sección"
            header-class="dashboard__col-wide"
            body-class="dashboard__col-wide"
          >
            <template #body="{ data: item }">
              {{ label(SECTION_LABELS, item.seccion) }}
            </template>
          </Column>
        </DataTable>
      </section>

      <section
        class="dashboard__breakdown"
        aria-labelledby="breakdown-title"
      >
        <h2
          id="breakdown-title"
          class="dashboard__subtitle"
        >
          Desglose de pendientes
        </h2>
        <Tabs value="responsable">
          <TabList>
            <Tab
              v-for="group in breakdown"
              :key="group.value"
              :value="group.value"
            >
              {{ group.heading }}
            </Tab>
          </TabList>
          <TabPanels>
            <TabPanel
              v-for="group in breakdown"
              :key="group.value"
              :value="group.value"
            >
              <BreakdownTable
                :heading="group.heading"
                :items="group.items"
              />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { getErrorMessage } from '../api/errors'
import BreakdownTable from '../components/BreakdownTable.vue'
import { loadDashboard } from '../dashboard/loadDashboard'
import { formatDecimal, formatPercent, plural } from '../dashboard/format'
import { PRIORITY_LABELS, PRIORITY_SEVERITY, SECTION_LABELS, label } from '../constants/labels'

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

const breakdown = computed(() => [
  { value: 'responsable', heading: 'Responsable', items: data.value.byResponsable },
  { value: 'seccion', heading: 'Sección', items: data.value.bySection },
  { value: 'hotel', heading: 'Hotel', items: data.value.byHotel },
  { value: 'prioridad', heading: 'Prioridad', items: data.value.byPriority }
])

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
/* En escritorio, la tabla a la izquierda y las cifras a la derecha, de dos en dos: así la
   tabla cabe sin scroll en un portátil. En el código las cifras van primero, para que un
   lector de pantalla las lea antes que la lista. */
.dashboard__body {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
  gap: var(--app-space-5);
  align-items: start;
}
.dashboard__body > .dashboard__summary {
  grid-row: 1;
  grid-column: 2;
}
.dashboard__body > .dashboard__attention {
  grid-row: 1;
  grid-column: 1;
}
.dashboard__kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--app-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.dashboard__breakdown {
  grid-row: 2;
  grid-column: 1 / -1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--app-space-3);
  padding: var(--app-space-4);
  border: var(--app-border-width) solid var(--p-content-border-color);
  border-radius: var(--app-radius);
  background: var(--p-content-background);
}
.dashboard__summary,
.dashboard__attention {
  display: grid;
  gap: var(--app-space-3);
}
.dashboard__subtitle {
  margin: 0;
}
.dashboard__attention a,
.dashboard__attention a:visited {
  color: var(--p-primary-color);
}
.dashboard__attention :deep(.dashboard__nowrap) {
  white-space: nowrap;
}
.dashboard__responsable {
  display: block;
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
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
  .dashboard__body {
    grid-template-columns: minmax(0, 1fr);
  }
  .dashboard__body > .dashboard__summary,
  .dashboard__body > .dashboard__attention,
  .dashboard__body > .dashboard__breakdown {
    grid-row: auto;
    grid-column: auto;
  }
  .dashboard__kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 47.99rem) {
  .dashboard__kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  /* En el móvil la tabla se queda con NC, prioridad y retraso. Las celdas las pinta DataTable,
     por eso :deep. */
  .dashboard__attention :deep(.dashboard__col-wide) {
    display: none;
  }
  /* Hasta 320 px de ancho: el desglose recorta su relleno lateral para que la tabla quepa. */
  .dashboard__breakdown {
    padding: var(--app-space-3);
  }
  .dashboard__breakdown :deep(.p-tabpanels) {
    padding-inline: 0;
  }
  /* Sin primera y última página, el paginador cabe en una línea a 360 px. */
  .dashboard__attention :deep(.p-paginator-first),
  .dashboard__attention :deep(.p-paginator-last) {
    display: none;
  }
}
</style>
