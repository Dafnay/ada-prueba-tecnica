<template>
  <Dialog
    :visible="visible"
    :header="change?.action"
    modal
    :closable="false"
    :close-on-escape="!saving"
    :draggable="false"
    class="issue-status-dialog"
    @update:visible="emit('update:visible', $event)"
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
          @click="emit('update:visible', false)"
        />
        <Button
          :label="change.action"
          :loading="saving"
          @click="confirmStatus"
        />
      </div>
    </div>
  </Dialog>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Textarea from 'primevue/textarea'
import { getErrorMessage } from '../api/errors'
import { changeIssueStatus } from '../api/issues'
import { NEXT_STATUS, STATUS_ACTION_LABELS, STATUS_LABELS, label } from '../constants/labels'

const props = defineProps({
  issue: { type: Object, required: true },
  visible: { type: Boolean, default: false }
})

const emit = defineEmits(['update:visible', 'changed'])

const change = ref(null)
const comment = ref('')
const commentMissing = ref(false)
const saving = ref(false)
const saveError = ref(null)
const commentInput = ref(null)

const commentInvalid = computed(() => commentMissing.value && !comment.value.trim())

// El cambio se fija al abrirse, con la NC de ese momento: así el título no cambia mientras el
// diálogo se cierra con la NC ya actualizada.
watch(
  () => props.visible,
  (open) => {
    if (!open) {
      return
    }
    const from = props.issue.estado
    const to = NEXT_STATUS[from]
    change.value = { from, to, action: STATUS_ACTION_LABELS[from], reopening: to === 'OPEN' }
    comment.value = ''
    commentMissing.value = false
    saveError.value = null
  },
  { immediate: true }
)

// Al abrirse, el foco va al comentario, el primer campo del diálogo.
async function focusComment() {
  await nextTick()
  commentInput.value?.$el.focus()
}

// La respuesta trae la NC ya actualizada, con su historial: la vista la pinta sin volver a pedirla.
async function confirmStatus() {
  const comentario = comment.value.trim()
  if (change.value.reopening && !comentario) {
    commentMissing.value = true
    return
  }
  saving.value = true
  saveError.value = null
  try {
    const updated = await changeIssueStatus(props.issue.id, change.value.to, comentario || null)
    emit('changed', updated)
    emit('update:visible', false)
  } catch (changeError) {
    saveError.value = getErrorMessage(changeError)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.issue__meta {
  margin: 0;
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
</style>

<!-- El diálogo se pinta al final del <body>, fuera del alcance de los estilos scoped. -->
<style>
.issue-status-dialog {
  max-width: var(--app-width-narrow);
  margin: var(--app-space-4);
}
</style>
