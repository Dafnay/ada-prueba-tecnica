<template>
  <p
    v-if="items.length === 0"
    class="breakdown__empty"
  >
    Sin NC pendientes
  </p>
  <table
    v-else
    class="breakdown"
  >
    <thead>
      <tr>
        <th scope="col">
          {{ heading }}
        </th>
        <th
          scope="col"
          class="breakdown__bar-cell"
        >
          <span class="breakdown__sr-only">Proporción</span>
        </th>
        <th
          scope="col"
          class="breakdown__number breakdown__key breakdown__key--overdue"
        >
          Vencidas
        </th>
        <th
          scope="col"
          class="breakdown__number breakdown__key breakdown__key--on-time breakdown__on-time"
        >
          En plazo
        </th>
        <th
          scope="col"
          class="breakdown__number"
        >
          Pendientes
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="item in rows"
        :key="item.key"
      >
        <td class="breakdown__name">
          {{ item.label }}
        </td>
        <td class="breakdown__bar-cell">
          <div
            class="breakdown__bar"
            aria-hidden="true"
            :style="{ '--bar-width': item.barWidth, '--bar-overdue-width': item.overdueWidth }"
          >
            <span class="breakdown__bar-overdue" />
          </div>
        </td>
        <td class="breakdown__number">
          {{ item.overdue }}
        </td>
        <td class="breakdown__number breakdown__on-time">
          {{ item.total - item.overdue }}
        </td>
        <td class="breakdown__number">
          {{ item.total }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  heading: { type: String, required: true },
  items: { type: Array, required: true }
})

function percent(part, whole) {
  return whole > 0 ? `${(part / whole) * 100}%` : '0%'
}

// El ancho de cada barra es proporcional a la fila con más pendientes del bloque.
const rows = computed(() => {
  const max = Math.max(...props.items.map((item) => item.total))
  return props.items.map((item) => ({
    ...item,
    barWidth: percent(item.total, max),
    overdueWidth: percent(item.overdue, item.total)
  }))
})
</script>

<style scoped>
.breakdown {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--app-font-size-sm);
}
.breakdown th,
.breakdown td {
  padding: var(--app-space-2) var(--app-space-3);
  border-bottom: var(--app-border-width) solid var(--p-content-border-color);
  text-align: left;
}
.breakdown th {
  color: var(--p-text-muted-color);
}
.breakdown__name {
  white-space: nowrap;
}
/* La barra se queda con el ancho que dejan libre el nombre y las cifras, que no se parten. */
.breakdown__bar-cell {
  position: relative;
  width: 100%;
}
.breakdown .breakdown__number {
  text-align: right;
  white-space: nowrap;
}
.breakdown__bar {
  display: flex;
  width: var(--bar-width);
  height: var(--app-space-3);
  overflow: hidden;
  border-radius: var(--app-radius);
  background: var(--p-primary-color);
}
.breakdown__bar-overdue {
  width: var(--bar-overdue-width);
  background: var(--p-red-600);
}
/* El punto de color delante de "Vencidas" y "En plazo" hace de leyenda de la barra. */
.breakdown__key::before {
  content: '';
  display: inline-block;
  width: var(--app-space-2);
  height: var(--app-space-2);
  margin-right: var(--app-space-1);
  border-radius: var(--app-radius);
  vertical-align: middle;
}
.breakdown__key--overdue::before {
  background: var(--p-red-600);
}
.breakdown__key--on-time::before {
  background: var(--p-primary-color);
}
.breakdown__sr-only {
  position: absolute;
  clip-path: inset(50%);
  white-space: nowrap;
}
.breakdown__empty {
  margin: 0;
  color: var(--p-text-muted-color);
}
/* En el móvil no cabe la barra, y sin ella "En plazo" solo sería la resta de las otras dos y el
   punto de leyenda no tiene qué explicar. La tabla llega hasta el borde del panel para caber en
   320 px. */
@media (max-width: 47.99rem) {
  .breakdown__bar-cell,
  .breakdown__on-time {
    display: none;
  }
  .breakdown__key::before {
    display: none;
  }
  .breakdown th,
  .breakdown td {
    padding: var(--app-space-2) var(--app-space-1);
  }
  .breakdown th:first-child,
  .breakdown td:first-child {
    padding-left: 0;
  }
  .breakdown th:last-child,
  .breakdown td:last-child {
    padding-right: 0;
  }
  .breakdown__name {
    white-space: normal;
  }
}
</style>
