<template>
  <section
    class="issue"
    :aria-busy="loading ? 'true' : undefined"
  >
    <router-link
      class="issue__back"
      :to="backTo"
    >
      ← Volver al cuadro de mando
    </router-link>

    <ProgressSpinner
      v-if="loading"
      class="issue__spinner"
      aria-label="Cargando la NC"
    />

    <div
      v-else-if="error"
      class="issue__error"
    >
      <Message severity="error">
        {{ error.message }}
      </Message>
      <Button
        v-if="error.retry"
        label="Reintentar"
        icon="pi pi-refresh"
        severity="secondary"
        @click="load"
      />
    </div>

    <template v-else-if="nc">
      <header class="issue__header">
        <h1 class="issue__title">
          {{ nc.titulo }}
        </h1>
        <div class="issue__status">
          <div class="issue__tags">
            <Tag
              :value="label(STATUS_LABELS, nc.estado)"
              :severity="STATUS_SEVERITY[nc.estado]"
            />
            <Tag
              :value="label(PRIORITY_LABELS, nc.prioridad)"
              :severity="PRIORITY_SEVERITY[nc.prioridad]"
            />
            <span
              v-if="nc.overdue"
              class="issue__late"
            >
              Vencida hace {{ plural(daysLate, 'día', 'días') }}
            </span>
          </div>
          <Button
            v-if="NEXT_STATUS[nc.estado]"
            :label="STATUS_ACTION_LABELS[nc.estado]"
            @click="dialogVisible = true"
          />
        </div>
      </header>

      <IssueStatusDialog
        v-model:visible="dialogVisible"
        :issue="nc"
        @changed="showUpdatedIssue"
      />

      <div class="issue__body">
        <div class="issue__column">
          <section
            class="issue__card"
            aria-labelledby="data-title"
          >
            <h2
              id="data-title"
              class="issue__subtitle"
            >
              Datos
            </h2>
            <p class="issue__text">
              {{ nc.descripcion }}
            </p>
            <dl class="issue__fields">
              <div
                v-for="field in fields"
                :key="field.label"
                class="issue__field"
              >
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section
            class="issue__card"
            aria-labelledby="history-title"
          >
            <h2
              id="history-title"
              class="issue__subtitle"
            >
              Historial
            </h2>
            <Timeline
              :value="nc.historial"
              class="issue__timeline"
            >
              <template #content="{ item }">
                <p class="issue__event">
                  {{ transition(item) }}
                </p>
                <p class="issue__meta">
                  {{ formatDateTime(item.changedAt) }} · {{ item.changedBy }}
                </p>
                <p
                  v-if="item.comentario"
                  class="issue__text"
                >
                  {{ item.comentario }}
                </p>
              </template>
            </Timeline>
          </section>
        </div>

        <div class="issue__column issue__column--side">
          <section
            class="issue__card"
            aria-labelledby="hotel-title"
          >
            <h2
              id="hotel-title"
              class="issue__subtitle"
            >
              Hotel
            </h2>
            <dl class="issue__fields issue__fields--single">
              <div class="issue__field">
                <dt>Nombre</dt>
                <dd>{{ nc.hotelNombre }}</dd>
              </div>
              <div class="issue__field">
                <dt>Ciudad</dt>
                <dd>{{ nc.ciudad }}</dd>
              </div>
            </dl>
          </section>

          <IssueAuditCard
            :hotel-id="nc.hotelId"
            :audit-id="nc.auditId"
            :plantilla="nc.auditPlantilla"
          />
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import Timeline from 'primevue/timeline'
import { getErrorMessage } from '../api/errors'
import { fetchIssue } from '../api/issues'
import IssueAuditCard from '../components/IssueAuditCard.vue'
import IssueStatusDialog from '../components/IssueStatusDialog.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { daysBetween, formatDate, formatDateTime, plural } from '../dashboard/format'
import { todayIso } from '../dashboard/loadDashboard'
import {
  NEXT_STATUS,
  PRIORITY_LABELS,
  PRIORITY_SEVERITY,
  SECTION_LABELS,
  STATUS_ACTION_LABELS,
  STATUS_LABELS,
  STATUS_SEVERITY,
  label
} from '../constants/labels'

const props = defineProps({
  id: { type: String, required: true }
})

const VALID_ID = /^[1-9]\d*$/
const INVALID_ID_MESSAGE = 'El identificador de la NC no es válido'
const NOT_FOUND = 404

const router = useRouter()

// Si se llegó desde el cuadro de mando, "Volver" regresa a esa misma URL, con sus filtros.
const previous = router.options.history.state.back
const backTo =
  typeof previous === 'string' && router.resolve(previous).name === 'home'
    ? previous
    : { name: 'home' }

const { data: nc, loading, error: loadError, reload } = useAsyncData(fetchIssue)

const invalidId = computed(() => !VALID_ID.test(props.id))

// Un id mal escrito o una NC que no existe no mejoran al repetir la petición: sin "Reintentar".
const error = computed(() => {
  if (invalidId.value) {
    return { message: INVALID_ID_MESSAGE, retry: false }
  }
  if (!loadError.value) {
    return null
  }
  return {
    message: getErrorMessage(loadError.value),
    retry: loadError.value?.response?.status !== NOT_FOUND
  }
})

function load() {
  if (!invalidId.value) {
    reload(Number(props.id))
  }
}

watch(() => props.id, load, { immediate: true })

const daysLate = computed(() => daysBetween(nc.value.dueDate, todayIso()))

const fields = computed(() => [
  { label: 'Sección', value: label(SECTION_LABELS, nc.value.seccion) },
  { label: 'Responsable', value: nc.value.responsable },
  { label: 'Abierta', value: formatDate(nc.value.openedAt) },
  { label: 'Fecha objetivo', value: formatDate(nc.value.dueDate) },
  { label: 'Cerrada', value: formatDate(nc.value.closedAt) },
  { label: 'NC', value: `#${nc.value.id}` }
])

const dialogVisible = ref(false)

// El PATCH devuelve la NC ya actualizada, con su historial: se pinta sin volver a pedirla.
function showUpdatedIssue(updated) {
  nc.value = updated
}

function transition(event) {
  const to = label(STATUS_LABELS, event.toStatus)
  return event.fromStatus ? `${label(STATUS_LABELS, event.fromStatus)} → ${to}` : to
}
</script>

<style scoped>
.issue {
  display: grid;
  gap: var(--app-space-4);
}
.issue__back,
.issue__back:visited {
  justify-self: start;
  color: var(--p-primary-color);
}
.issue__spinner {
  justify-self: center;
}
.issue__error {
  display: grid;
  gap: var(--app-space-3);
  justify-items: start;
}
.issue__header {
  display: grid;
  gap: var(--app-space-2);
}
.issue__title,
.issue__subtitle,
.issue__text,
.issue__event,
.issue__meta {
  margin: 0;
}
.issue__title {
  font-size: var(--app-font-size-xl);
}
.issue__status {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-2);
  align-items: center;
  justify-content: space-between;
}
.issue__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-2);
  align-items: center;
}
.issue__late {
  color: var(--p-red-700);
  font-weight: 600;
}
.issue__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--app-space-4);
  align-items: start;
}
.issue__column {
  display: grid;
  gap: var(--app-space-4);
  min-width: 0;
}
.issue__card {
  display: grid;
  align-content: start;
  gap: var(--app-space-3);
  padding: var(--app-space-4);
  border: var(--app-border-width) solid var(--p-content-border-color);
  border-radius: var(--app-radius);
  background: var(--p-content-background);
}
.issue__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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
.issue__event {
  font-weight: 600;
}
.issue__meta {
  color: var(--p-text-muted-color);
  font-size: var(--app-font-size-sm);
}
/* La línea de tiempo va pegada a la izquierda: sin la columna opuesta, que PrimeVue reserva vacía. */
.issue__timeline :deep(.p-timeline-event-opposite) {
  display: none;
}
.issue__timeline :deep(.p-timeline-event-content) {
  padding-bottom: var(--app-space-4);
}
@media (min-width: 48rem) {
  .issue__fields:not(.issue__fields--single) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
/* En tablet, hotel y auditoría son cortas y caben una al lado de la otra. */
@media (min-width: 48rem) and (max-width: 63.99rem) {
  .issue__column--side {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 64rem) {
  .issue__body {
    grid-template-columns: minmax(0, 3fr) minmax(0, 1.3fr);
  }
}
</style>
