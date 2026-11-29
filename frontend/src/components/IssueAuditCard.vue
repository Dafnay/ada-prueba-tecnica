<template>
  <section
    class="issue__card"
    aria-labelledby="audit-title"
  >
    <h2
      id="audit-title"
      class="issue__subtitle"
    >
      Auditoría de origen
    </h2>
    <ProgressSpinner
      v-if="loading"
      class="issue__audit-spinner"
      aria-label="Cargando la auditoría"
    />
    <template v-else>
      <p
        v-if="audit"
        class="issue__score"
      >
        {{ audit.puntuacion }}<span class="issue__score-max"> / 100</span>
      </p>
      <dl class="issue__fields issue__fields--single">
        <div class="issue__field">
          <dt>Plantilla</dt>
          <dd>{{ audit ? audit.plantilla : plantilla }}</dd>
        </div>
        <template v-if="audit">
          <div class="issue__field">
            <dt>Fecha</dt>
            <dd>{{ formatDate(audit.fecha) }}</dd>
          </div>
          <div class="issue__field">
            <dt>Auditor</dt>
            <dd>{{ audit.auditor }}</dd>
          </div>
          <div class="issue__field">
            <dt>Estado</dt>
            <dd>{{ label(AUDIT_STATUS_LABELS, audit.estado) }}</dd>
          </div>
        </template>
      </dl>
      <p
        v-if="!audit"
        class="issue__meta"
      >
        No se pudieron cargar los datos de la auditoría
      </p>
    </template>
  </section>
</template>

<script setup>
import { watch } from 'vue'
import ProgressSpinner from 'primevue/progressspinner'
import { fetchAudit } from '../api/audits'
import { useAsyncData } from '../composables/useAsyncData'
import { formatDate } from '../dashboard/format'
import { AUDIT_STATUS_LABELS, label } from '../constants/labels'

// plantilla: la que trae la NC, que se enseña si la auditoría no se puede cargar.
const props = defineProps({
  hotelId: { type: Number, required: true },
  auditId: { type: Number, required: true },
  plantilla: { type: String, required: true }
})

// La auditoría llega aparte: si falla, el resto del detalle se sigue viendo.
const { data: audit, loading, reload } = useAsyncData(fetchAudit)

watch([() => props.hotelId, () => props.auditId], ([hotelId, auditId]) => reload(hotelId, auditId), {
  immediate: true
})
</script>

<style scoped>
.issue__subtitle,
.issue__meta {
  margin: 0;
}
.issue__fields {
  display: grid;
  gap: var(--app-space-3);
  margin: 0;
}
.issue__fields--single {
  grid-template-columns: minmax(0, 1fr);
}
.issue__field {
  display: grid;
  gap: var(--app-space-1);
}
.issue__field dt {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
}
.issue__field dd {
  margin: 0;
}
.issue__score {
  margin: 0;
  font-size: var(--app-font-size-xl);
  font-weight: 700;
}
.issue__score-max {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
  font-weight: 400;
}
.issue__audit-spinner {
  width: var(--app-space-6);
  height: var(--app-space-6);
}
.issue__meta {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
}
</style>
