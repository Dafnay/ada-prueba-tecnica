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
            @click="openStatusDialog"
          />
        </div>
      </header>

      <Dialog
        v-model:visible="dialogVisible"
        :header="change?.action"
        modal
        :closable="false"
        :close-on-escape="!saving"
        :draggable="false"
        class="issue-status-dialog"
        @show="focusComment"
      >
        <div
          v-if="change"
          class="issue__form"
        >
          <p class="issue__meta">
            Pasa de «{{ label(STATUS_LABELS, change.from) }}» a «{{ label(STATUS_LABELS, change.to) }}».
            El cambio queda en el historial con tu usuario.
          </p>
          <div class="issue__comment">
            <label for="status-comment">
              Comentario<span v-if="!change.reopening"> (opcional)</span>
            </label>
            <Textarea
              id="status-comment"
              ref="commentInput"
              v-model="comment"
              rows="4"
              maxlength="1000"
              fluid
              :placeholder="change.reopening ? 'Por qué se reabre' : 'Qué se ha hecho'"
              :invalid="commentInvalid"
              :aria-describedby="commentInvalid ? 'status-comment-error' : undefined"
            />
            <Message
              v-if="commentInvalid"
              id="status-comment-error"
              severity="error"
              size="small"
              variant="simple"
            >
              Para reabrir hace falta un comentario
            </Message>
          </div>
          <Message
            v-if="saveError"
            severity="error"
          >
            {{ saveError }}
          </Message>
          <div class="issue__actions">
            <Button
              label="Cancelar"
              severity="secondary"
              :disabled="saving"
              @click="dialogVisible = false"
            />
            <Button
              :label="change.action"
              :loading="saving"
              @click="confirmStatus"
            />
          </div>
        </div>
      </Dialog>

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
              v-if="auditLoading"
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
                  <dd>{{ audit ? audit.plantilla : nc.auditPlantilla }}</dd>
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
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import Timeline from 'primevue/timeline'
import { fetchAudit } from '../api/audits'
import { getErrorMessage } from '../api/errors'
import { changeIssueStatus, fetchIssue } from '../api/issues'
import { daysBetween } from '../dashboard/computeDashboard'
import { formatDate, formatDateTime, plural } from '../dashboard/format'
import { todayIso } from '../dashboard/loadDashboard'
import {
  AUDIT_STATUS_LABELS,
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

const loading = ref(true)
const error = ref(null)
const nc = ref(null)
const audit = ref(null)
const auditLoading = ref(false)

// La auditoría llega aparte: si falla, el resto del detalle se sigue viendo.
async function loadAudit(issue) {
  audit.value = null
  auditLoading.value = true
  try {
    audit.value = await fetchAudit(issue.hotelId, issue.auditId)
  } catch {
    audit.value = null
  } finally {
    auditLoading.value = false
  }
}

// Un id mal escrito o una NC que no existe no mejoran al repetir la petición: sin "Reintentar".
async function load() {
  nc.value = null
  if (!VALID_ID.test(props.id)) {
    error.value = { message: INVALID_ID_MESSAGE, retry: false }
    loading.value = false
    return
  }
  loading.value = true
  error.value = null
  try {
    nc.value = await fetchIssue(Number(props.id))
    loadAudit(nc.value)
  } catch (loadError) {
    error.value = {
      message: getErrorMessage(loadError),
      retry: loadError?.response?.status !== NOT_FOUND
    }
  } finally {
    loading.value = false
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
const change = ref(null)
const comment = ref('')
const commentMissing = ref(false)
const saving = ref(false)
const saveError = ref(null)

const commentInput = ref(null)

const commentInvalid = computed(() => commentMissing.value && !comment.value.trim())

// El cambio se fija al abrir el diálogo: así su título no cambia mientras se cierra.
function openStatusDialog() {
  const from = nc.value.estado
  const to = NEXT_STATUS[from]
  change.value = { from, to, action: STATUS_ACTION_LABELS[from], reopening: to === 'OPEN' }
  comment.value = ''
  commentMissing.value = false
  saveError.value = null
  dialogVisible.value = true
}

// Al abrirse, el foco va al comentario, el primer campo del diálogo.
async function focusComment() {
  await nextTick()
  commentInput.value?.$el.focus()
}

// La respuesta trae la NC ya actualizada, con su historial: no hace falta volver a pedirla.
async function confirmStatus() {
  const comentario = comment.value.trim()
  if (change.value.reopening && !comentario) {
    commentMissing.value = true
    return
  }
  saving.value = true
  saveError.value = null
  try {
    nc.value = await changeIssueStatus(nc.value.id, change.value.to, comentario || null)
    dialogVisible.value = false
  } catch (changeError) {
    saveError.value = getErrorMessage(changeError)
  } finally {
    saving.value = false
  }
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
.issue__form,
.issue__comment {
  display: grid;
  gap: var(--app-space-2);
}
.issue__form {
  gap: var(--app-space-4);
}
.issue__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-space-2);
  justify-content: flex-end;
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

<!-- El diálogo se pinta al final del <body>, fuera del alcance de los estilos scoped. -->
<style>
.issue-status-dialog {
  max-width: var(--app-width-narrow);
  margin: var(--app-space-4);
}
</style>
