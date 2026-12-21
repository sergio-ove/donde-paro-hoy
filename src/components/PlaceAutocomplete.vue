<script setup lang="ts">
import { onBeforeUnmount, ref, useId } from 'vue'
import { suggestPlaces, type Suggestion } from '@/services/autocomplete'
import type { Location } from '@/types'

defineProps<{ placeholder?: string }>()

/** Texto escrito en el campo */
const query = defineModel<string>({ required: true })
/** Lugar elegido de la lista (null si el usuario ha escrito a mano) */
const selected = defineModel<Location | null>('selected', { default: null })

/** Espera desde la última tecla antes de pedir sugerencias */
const DEBOUNCE_MS = 300
/** Letras mínimas para empezar a sugerir */
const MIN_CHARS = 3

const suggestions = ref<Suggestion[]>([])
const open = ref(false)
const activeIndex = ref(-1)
const listId = useId()

let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined

function onInput() {
  selected.value = null // el texto ya no corresponde a la sugerencia elegida
  clearTimeout(timer)
  const text = query.value.trim()
  if (text.length < MIN_CHARS) {
    close()
    return
  }
  timer = setTimeout(() => fetchSuggestions(text), DEBOUNCE_MS)
}

async function fetchSuggestions(text: string) {
  controller?.abort() // cancela la petición anterior si aún no ha respondido
  const current = (controller = new AbortController())
  try {
    const result = await suggestPlaces(text, current.signal)
    // Si mientras tanto se eligió, borró o cerró, esta respuesta ya no vale: no reabrir la lista
    if (current.signal.aborted) return
    suggestions.value = result
    activeIndex.value = -1
    open.value = result.length > 0
  } catch (e) {
    if ((e as Error).name !== 'AbortError') close() // si falla, se sigue pudiendo escribir a mano
  }
}

function choose(s: Suggestion) {
  query.value = s.name
  selected.value = { lat: s.lat, lng: s.lng, label: s.label }
  close()
}

/** Cierra la lista y anula cualquier búsqueda pendiente (en espera o en curso) */
function close() {
  clearTimeout(timer)
  controller?.abort()
  open.value = false
  activeIndex.value = -1
}

function onKeydown(e: KeyboardEvent) {
  if (!open.value) return
  const last = suggestions.value.length - 1
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = activeIndex.value >= last ? 0 : activeIndex.value + 1
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value = activeIndex.value <= 0 ? last : activeIndex.value - 1
  } else if (e.key === 'Enter' && activeIndex.value >= 0) {
    e.preventDefault() // elegir la sugerencia, no enviar el formulario
    choose(suggestions.value[activeIndex.value]!)
  } else if (e.key === 'Escape') {
    close()
  }
}

onBeforeUnmount(close)
</script>

<template>
  <div class="autocomplete">
    <input
      v-model="query"
      :placeholder="placeholder"
      required
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined"
      @input="onInput"
      @keydown="onKeydown"
      @blur="close"
    />
    <ul v-if="open" :id="listId" role="listbox" class="suggestions">
      <!-- mousedown.prevent: evita que el input pierda el foco (y cierre la lista) antes del click -->
      <li
        v-for="(s, i) in suggestions"
        :id="`${listId}-${i}`"
        :key="s.id"
        role="option"
        :aria-selected="i === activeIndex"
        :class="{ active: i === activeIndex }"
        @mousedown.prevent="choose(s)"
        @mouseenter="activeIndex = i"
      >
        <span class="name">{{ s.name }}</span>
        <span v-if="s.detail" class="detail">{{ s.detail }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.autocomplete {
  position: relative;
}
input {
  width: 100%;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
}
.suggestions {
  position: absolute;
  z-index: 1000; /* por encima del mapa */
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  margin: 0;
  padding: 0.25rem 0;
  list-style: none;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.12);
}
li {
  display: flex;
  flex-direction: column;
  padding: 0.35rem 0.6rem;
  cursor: pointer;
}
li.active {
  background: var(--accent-soft);
}
.name {
  color: var(--text-h);
}
.detail {
  font-size: 0.8rem;
}
</style>
