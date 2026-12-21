<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useTripStore } from '@/stores/trip'
import type { PlaceKind } from '@/types'
import { describePlace, displayHost } from '@/utils/describe'

const trip = useTripStore()
const listEl = ref<HTMLUListElement | null>(null)

/** Cada sitio junto a su descripción, calculada una vez por búsqueda */
const items = computed(() =>
  trip.places.map((place) => {
    const d = describePlace(place)
    return { place, d, hasDetails: Boolean(d.text || d.address || d.openingHours || d.phone || d.website) }
  }),
)

const typeLabels: Record<PlaceKind, string> = {
  bar: 'Bar',
  pub: 'Pub',
  restaurant: 'Restaurante',
  cafe: 'Cafetería',
  fast_food: 'Comida rápida',
  services: 'Área de servicio (sin locales registrados)',
}

const summary = computed(() => {
  if (!trip.route) return null
  const km = (trip.route.distance / 1000).toFixed(1)
  const totalMin = Math.round(trip.route.duration / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  const count = trip.places.length
  return `${km} km · ${h ? `${h} h ` : ''}${m} min · ${count} ${count === 1 ? 'sitio' : 'sitios'}`
})

/** Pulsar el mismo sitio otra vez pliega su ficha */
function toggle(id: string) {
  trip.selectedPlaceId = trip.selectedPlaceId === id ? null : id
}

// Si el sitio se elige desde el mapa, la lista se desplaza hasta él (en móvil puede quedar fuera de vista)
watch(
  () => trip.selectedPlaceId,
  async (id) => {
    if (!id) return
    await nextTick() // esperar a que se despliegue la ficha
    listEl.value
      ?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  },
)
</script>

<template>
  <section v-if="trip.route" class="place-list">
    <h2>Paradas sugeridas</h2>
    <p class="summary" aria-live="polite">Trayecto: {{ summary }}</p>

    <p v-if="trip.places.length === 0" class="empty">
      No hay áreas de servicio junto a la ruta. Prueba a aumentar la distancia máxima.
    </p>

    <ul ref="listEl">
      <li
        v-for="{ place, d, hasDetails } in items"
        :key="place.id"
        :data-id="place.id"
        :class="{ selected: place.id === trip.selectedPlaceId }"
      >
        <!-- Un botón real: se puede usar con teclado y los lectores de pantalla lo anuncian -->
        <button
          type="button"
          class="item"
          :aria-expanded="place.id === trip.selectedPlaceId"
          :aria-controls="`detalle-${place.id}`"
          @click="toggle(place.id)"
        >
          <strong>{{ place.name }}</strong>
          <span class="meta">
            {{ typeLabels[place.type] }} · km {{ place.kmFromStart.toFixed(0) }}
          </span>
          <span v-if="place.type !== 'services' && place.serviceArea !== place.name" class="meta">
            ⛽ {{ place.serviceArea }}
          </span>
          <span v-if="d.features.length" class="features">
            <span v-for="f in d.features" :key="f" class="chip">{{ f }}</span>
          </span>
        </button>

        <!-- Ficha completa solo del sitio seleccionado. Fuera del botón porque lleva enlaces -->
        <div v-if="place.id === trip.selectedPlaceId" :id="`detalle-${place.id}`" class="details">
          <p v-if="d.text" class="text">{{ d.text }}</p>
          <span v-if="d.address">📍 {{ d.address }}</span>
          <span v-if="d.openingHours">🕒 {{ d.openingHours }}</span>
          <a v-if="d.phone" :href="`tel:${d.phone.replace(/\s/g, '')}`">📞 {{ d.phone }}</a>
          <a v-if="d.website" :href="d.website" target="_blank" rel="noopener noreferrer">
            🌐 {{ displayHost(d.website) }}
          </a>
          <span v-if="!hasDetails" class="none">No hay más datos de este sitio en OpenStreetMap.</span>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  font-size: 1.1rem;
}
.summary,
.empty {
  margin: 0.25rem 0 0.75rem;
  font-size: 0.9rem;
}
ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
li {
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
}
li.selected {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  min-height: 44px; /* objetivo táctil mínimo recomendado */
  padding: 0.55rem 0.7rem;
  border: none;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.item:hover {
  background: var(--bg-soft);
}
li.selected .item:hover {
  background: transparent;
}
.item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
strong {
  color: var(--text-h);
}
.meta {
  font-size: 0.85rem;
}
.features {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.35rem;
}
.chip {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
  font-size: 0.75rem;
}
.details {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0 0.7rem 0.6rem;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--border);
  font-size: 0.85rem;
}
.details a {
  align-self: flex-start;
  padding: 0.15rem 0; /* un poco más de zona táctil en móvil */
}
.text {
  margin: 0 0 0.2rem;
  font-style: italic;
}
.none {
  opacity: 0.75;
}
</style>
