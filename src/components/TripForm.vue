<script setup lang="ts">
import PlaceAutocomplete from '@/components/PlaceAutocomplete.vue'
import { useTripStore } from '@/stores/trip'
import type { PlaceType } from '@/types'

const trip = useTripStore()

const typeOptions: { value: PlaceType; label: string }[] = [
  { value: 'bar', label: 'Bares' },
  { value: 'pub', label: 'Pubs' },
  { value: 'restaurant', label: 'Restaurantes' },
  { value: 'cafe', label: 'Cafeterías' },
  { value: 'fast_food', label: 'Comida rápida' },
]

function onSubmit() {
  if (!trip.originQuery.trim() || !trip.destinationQuery.trim()) return
  trip.planTrip()
}
</script>

<template>
  <form class="trip-form" @submit.prevent="onSubmit">
    <label>
      Origen
      <PlaceAutocomplete
        v-model="trip.originQuery"
        v-model:selected="trip.originChoice"
        placeholder="Ej. Madrid"
      />
    </label>
    <label>
      Destino
      <PlaceAutocomplete
        v-model="trip.destinationQuery"
        v-model:selected="trip.destinationChoice"
        placeholder="Ej. Zaragoza"
      />
    </label>

    <fieldset>
      <legend>Qué buscar en las áreas de servicio</legend>
      <label v-for="opt in typeOptions" :key="opt.value" class="check">
        <input v-model="trip.filters.types" type="checkbox" :value="opt.value" />
        {{ opt.label }}
      </label>
    </fieldset>

    <label>
      Distancia máxima del área de servicio a la ruta: {{ trip.filters.radius }} m
      <input v-model.number="trip.filters.radius" type="range" min="100" max="1000" step="50" />
    </label>

    <button type="submit" :disabled="trip.loading">
      {{ trip.loading ? 'Buscando…' : 'Buscar paradas' }}
    </button>
    <p v-if="trip.error" class="error">{{ trip.error }}</p>
  </form>
</template>

<style scoped>
.trip-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.9rem;
}
input:not([type]),
input[type='text'] {
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
}
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 6px;
}
.check {
  flex-direction: row;
  align-items: center;
}
button {
  padding: 0.6rem;
  border: none;
  border-radius: 6px;
  background: var(--accent);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.error {
  color: var(--error);
  margin: 0;
}
</style>
