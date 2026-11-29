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

    <Button
      class="dashboard__filters-toggle"
      :label="toggleLabel"
      icon="pi pi-filter"
      severity="secondary"
      :aria-expanded="filtersOpen ? 'true' : 'false'"
      aria-controls="dashboard-filters"
      @click="filtersOpen = !filtersOpen"
    />
    <form
      id="dashboard-filters"
      class="dashboard__filters"
      :class="{ 'is-open': filtersOpen }"
      aria-label="Filtros"
      @submit.prevent
    >
      <div class="dashboard__field">
        <label
          id="filter-hotel-label"
          for="filter-hotel"
        >
          Hotel
        </label>
        <Select
          v-model="hotelId"
          input-id="filter-hotel"
          aria-labelledby="filter-hotel-label"
          :options="hotelOptions"
          option-label="label"
          option-value="value"
          :placeholder="hotelsFailed ? 'No se pudieron cargar los hoteles' : 'Todos'"
          :disabled="hotelsFailed"
          show-clear
          fluid
        />
      </div>
      <div class="dashboard__field">
        <label
          id="filter-section-label"
          for="filter-section"
        >
          Sección
        </label>
        <Select
          v-model="section"
          input-id="filter-section"
          aria-labelledby="filter-section-label"
          :options="SECTION_OPTIONS"
          option-label="label"
          option-value="value"
          placeholder="Todas"
          show-clear
          fluid
        />
      </div>
      <div class="dashboard__field">
        <label
          id="filter-priority-label"
          for="filter-priority"
        >
          Prioridad
        </label>
        <Select
          v-model="priority"
          input-id="filter-priority"
          aria-labelledby="filter-priority-label"
          :options="PRIORITY_OPTIONS"
          option-label="label"
          option-value="value"
          placeholder="Todas"
          show-clear
          fluid
        />
      </div>
      <div class="dashboard__field">
        <label for="filter-from">Abiertas desde</label>
        <DatePicker
          v-model="fromDate"
          input-id="filter-from"
          :max-date="toDate ?? undefined"
          show-icon
          icon-display="input"
          show-button-bar
          fluid
        />
      </div>
      <div class="dashboard__field">
        <label for="filter-to">Abiertas hasta</label>
        <DatePicker
          v-model="toDate"
          input-id="filter-to"
          :min-date="fromDate ?? undefined"
          show-icon
          icon-display="input"
          show-button-bar
          fluid
        />
      </div>
      <Button
        class="dashboard__clear"
        label="Quitar filtros"
        icon="pi pi-times"
        severity="secondary"
        :disabled="!hasFilters"
        @click="clearFilters"
      />
    </form>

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
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import DatePicker from 'primevue/datepicker'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { getErrorMessage } from '../api/errors'
import { fetchHotels } from '../api/hotels'
import BreakdownTable from '../components/BreakdownTable.vue'
import { loadDashboard } from '../dashboard/loadDashboard'
import { formatDecimal, formatPercent, plural } from '../dashboard/format'
import { dateToIso, filtersFromQuery, isoToDate, queryFromFilters } from '../dashboard/filters'
import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  PRIORITY_SEVERITY,
  SECTION_LABELS,
  label
} from '../constants/labels'

const NO_DATA = '—'

const SECTION_OPTIONS = Object.entries(SECTION_LABELS).map(([value, text]) => ({ value, label: text }))
const PRIORITY_OPTIONS = PRIORITY_ORDER.map((value) => ({ value, label: PRIORITY_LABELS[value] }))

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const error = ref('')
const data = ref(null)
const filtersOpen = ref(false)
const hotelOptions = ref([])
const hotelsFailed = ref(false)

// Los filtros viven en la URL: sobreviven a una recarga y se pueden compartir.
const filters = computed(() => filtersFromQuery(route.query))
const activeFilters = computed(() => Object.keys(filters.value).length)
const hasFilters = computed(() => activeFilters.value > 0)
// En el móvil el panel empieza plegado: el botón dice cuántos filtros hay puestos.
const toggleLabel = computed(() => (hasFilters.value ? `Filtros (${activeFilters.value})` : 'Filtros'))

function setFilter(key, value) {
  router.replace({ query: queryFromFilters({ ...filters.value, [key]: value }) })
}

function clearFilters() {
  router.replace({ query: {} })
}

function filterModel(key) {
  return computed({
    get: () => filters.value[key] ?? null,
    set: (value) => setFilter(key, value)
  })
}

function dateModel(key) {
  return computed({
    get: () => (filters.value[key] ? isoToDate(filters.value[key]) : null),
    set: (date) => setFilter(key, date ? dateToIso(date) : null)
  })
}

const hotelId = filterModel('hotelId')
const section = filterModel('section')
const priority = filterModel('priority')
const fromDate = dateModel('from')
const toDate = dateModel('to')

// Si los filtros cambian con una carga en marcha, solo se pinta la respuesta de la última.
let lastRequest = 0

async function load() {
  const request = ++lastRequest
  loading.value = true
  error.value = ''
  try {
    const result = await loadDashboard(filters.value)
    if (request === lastRequest) {
      data.value = result
    }
  } catch (loadError) {
    if (request === lastRequest) {
      error.value = getErrorMessage(loadError)
    }
  } finally {
    if (request === lastRequest) {
      loading.value = false
    }
  }
}

function sameQuery(a, b) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

async function loadHotels() {
  try {
    const hotels = await fetchHotels()
    hotelOptions.value = hotels.map((hotel) => ({ value: hotel.id, label: hotel.nombre }))
  } catch {
    hotelsFailed.value = true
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

// Una URL con filtros no válidos se limpia, y la carga llega con la URL ya limpia.
watch(
  () => route.query,
  (query) => {
    if (route.name !== 'home') {
      return
    }
    const clean = queryFromFilters(filtersFromQuery(query))
    if (!sameQuery(query, clean)) {
      router.replace({ query: clean })
      return
    }
    load()
  },
  { immediate: true }
)

onMounted(loadHotels)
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
/* Los cinco filtros y "Quitar filtros" en una fila. */
.dashboard__filters {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr)) auto;
  gap: var(--app-space-3);
  align-items: end;
}
.dashboard__field {
  display: grid;
  gap: var(--app-space-1);
  min-width: 0;
}
.dashboard__field label {
  font-size: var(--app-font-size-sm);
}
@media (min-width: 48rem) {
  .dashboard__filters-toggle {
    display: none;
  }
}
@media (max-width: 63.99rem) {
  .dashboard__filters {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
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
  /* En el móvil los filtros se pliegan tras el botón "Filtros", uno debajo de otro. */
  .dashboard__filters-toggle,
  .dashboard__clear {
    justify-self: start;
  }
  .dashboard__filters {
    grid-template-columns: minmax(0, 1fr);
  }
  .dashboard__filters:not(.is-open) {
    display: none;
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
