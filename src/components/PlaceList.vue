<script setup lang="ts">
import { computed } from 'vue'
import { useTripStore } from '@/stores/trip'
import type { PlaceKind } from '@/types'

const trip = useTripStore()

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
  return `${km} km · ${h ? `${h} h ` : ''}${m} min`
})
</script>

<template>
  <section v-if="trip.route" class="place-list">
    <h2>Paradas sugeridas</h2>
    <p class="summary">Trayecto: {{ summary }} · {{ trip.places.length }} sitios</p>

    <p v-if="trip.places.length === 0" class="empty">
      No hay áreas de servicio junto a la ruta. Prueba a aumentar la distancia máxima.
    </p>

    <ul>
      <li
        v-for="place in trip.places"
        :key="place.id"
        :class="{ selected: place.id === trip.selectedPlaceId }"
        @click="trip.selectedPlaceId = place.id"
      >
        <strong>{{ place.name }}</strong>
        <span class="meta">
          {{ typeLabels[place.type] ?? place.type }} · km {{ place.kmFromStart.toFixed(0) }}
          <template v-if="place.tags.cuisine"> · {{ place.tags.cuisine }}</template>
        </span>
        <span v-if="place.type !== 'services' && place.serviceArea !== place.name" class="meta">
          ⛽ {{ place.serviceArea }}
        </span>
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
  display: flex;
  flex-direction: column;
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  cursor: pointer;
}
li:hover {
  background: var(--bg-soft);
}
li.selected {
  border-color: var(--accent);
  background: var(--accent-soft);
}
strong {
  color: var(--text-h);
}
.meta {
  font-size: 0.85rem;
}
</style>
