<template>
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
      :value="items"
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
</template>

<script setup>
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'
import { plural } from '../dashboard/format'
import { PRIORITY_LABELS, PRIORITY_SEVERITY, SECTION_LABELS, label } from '../constants/labels'

defineProps({
  items: { type: Array, required: true }
})
</script>

<style scoped>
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
@media (max-width: 47.99rem) {
  /* En el móvil la tabla se queda con NC, prioridad y retraso. Las celdas las pinta DataTable,
     por eso :deep. */
  .dashboard__attention :deep(.dashboard__col-wide) {
    display: none;
  }
  /* Sin primera y última página, el paginador cabe en una línea a 360 px. */
  .dashboard__attention :deep(.p-paginator-first),
  .dashboard__attention :deep(.p-paginator-last) {
    display: none;
  }
}
</style>
