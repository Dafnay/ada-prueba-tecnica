<template>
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
      @click="emit('clear')"
    />
  </form>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import { fetchHotels } from '../api/hotels'
import { useAsyncData } from '../composables/useAsyncData'
import { dateToIso, isoToDate } from '../dashboard/filters'
import { PRIORITY_LABELS, PRIORITY_ORDER, SECTION_LABELS } from '../constants/labels'

const props = defineProps({
  filters: { type: Object, required: true }
})

const emit = defineEmits(['update', 'clear'])

const SECTION_OPTIONS = Object.entries(SECTION_LABELS).map(([value, text]) => ({ value, label: text }))
const PRIORITY_OPTIONS = PRIORITY_ORDER.map((value) => ({ value, label: PRIORITY_LABELS[value] }))

const filtersOpen = ref(false)
const activeFilters = computed(() => Object.keys(props.filters).length)
const hasFilters = computed(() => activeFilters.value > 0)
// En el móvil el panel empieza plegado: el botón dice cuántos filtros hay puestos.
const toggleLabel = computed(() => (hasFilters.value ? `Filtros (${activeFilters.value})` : 'Filtros'))

const { data: hotels, error: hotelsError, reload: loadHotels } = useAsyncData(fetchHotels)
const hotelOptions = computed(() =>
  (hotels.value ?? []).map((hotel) => ({ value: hotel.id, label: hotel.nombre }))
)
const hotelsFailed = computed(() => hotelsError.value !== null)

function filterModel(key) {
  return computed({
    get: () => props.filters[key] ?? null,
    set: (value) => emit('update', key, value)
  })
}

function dateModel(key) {
  return computed({
    get: () => (props.filters[key] ? isoToDate(props.filters[key]) : null),
    set: (date) => emit('update', key, date ? dateToIso(date) : null)
  })
}

const hotelId = filterModel('hotelId')
const section = filterModel('section')
const priority = filterModel('priority')
const fromDate = dateModel('from')
const toDate = dateModel('to')

onMounted(loadHotels)
</script>

<style scoped>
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
}
@media (max-width: 47.99rem) {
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
}
</style>
