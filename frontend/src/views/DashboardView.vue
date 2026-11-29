<template>
  <section
    class="dashboard"
    aria-labelledby="dashboard-title"
    :aria-busy="busy ? 'true' : undefined"
  >
    <h1
      id="dashboard-title"
      class="dashboard__title"
    >
      Cuadro de mando
    </h1>

    <DashboardFilters
      :filters="filters"
      @update="setFilter"
      @clear="clearFilters"
    />

    <ProgressSpinner
      v-if="busy"
      class="dashboard__spinner"
      aria-label="Cargando el cuadro de mando"
    />

    <div
      v-else-if="error"
      class="dashboard__error"
    >
      <Message severity="error">
        {{ getErrorMessage(error) }}
      </Message>
      <Button
        label="Reintentar"
        icon="pi pi-refresh"
        severity="secondary"
        @click="reload(filters)"
      />
    </div>

    <div
      v-else-if="data"
      class="dashboard__body"
    >
      <DashboardKpiCards :kpis="data.kpis" />

      <DashboardAttentionTable :items="data.attention" />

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
import { computed } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { getErrorMessage } from '../api/errors'
import BreakdownTable from '../components/BreakdownTable.vue'
import DashboardAttentionTable from '../components/DashboardAttentionTable.vue'
import DashboardFilters from '../components/DashboardFilters.vue'
import DashboardKpiCards from '../components/DashboardKpiCards.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { useRouteFilters } from '../composables/useRouteFilters'
import { loadDashboard } from '../dashboard/loadDashboard'
import { filtersFromQuery, queryFromFilters } from '../dashboard/filters'

const { data, loading, error, reload } = useAsyncData(loadDashboard)

const { filters, setFilter, clearFilters } = useRouteFilters({
  parse: filtersFromQuery,
  serialize: queryFromFilters,
  onChange: reload
})

// Hasta que llega la primera respuesta la pantalla está cargando, también mientras se limpia una
// URL con filtros no válidos.
const busy = computed(() => loading.value || (!data.value && !error.value))

const breakdown = computed(() => [
  { value: 'responsable', heading: 'Responsable', items: data.value.byResponsable },
  { value: 'seccion', heading: 'Sección', items: data.value.bySection },
  { value: 'hotel', heading: 'Hotel', items: data.value.byHotel },
  { value: 'prioridad', heading: 'Prioridad', items: data.value.byPriority }
])
</script>

<style scoped>
.dashboard {
  display: grid;
  gap: var(--app-space-5);
}
/* El título lo lee el lector de pantalla; a la vista, la página empieza por los filtros. */
.dashboard__title {
  position: absolute;
  margin: 0;
  clip-path: inset(50%);
  white-space: nowrap;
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
.dashboard__subtitle {
  margin: 0;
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
}
@media (max-width: 47.99rem) {
  /* Hasta 320 px de ancho: el desglose recorta su relleno lateral para que la tabla quepa. */
  .dashboard__breakdown {
    padding: var(--app-space-3);
  }
  .dashboard__breakdown :deep(.p-tabpanels) {
    padding-inline: 0;
  }
}
</style>
