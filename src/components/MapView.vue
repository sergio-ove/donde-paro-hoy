<script setup lang="ts">
import L from 'leaflet'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTripStore } from '@/stores/trip'
import type { Place, PlaceKind } from '@/types'
import { describePlace } from '@/utils/describe'

const trip = useTripStore()
const container = ref<HTMLDivElement | null>(null)

let map: L.Map | null = null
const routeLayer = L.layerGroup()
const placesLayer = L.layerGroup()
const markers = new Map<string, L.CircleMarker>()

const MARKER_COLORS: Partial<Record<PlaceKind, string>> = {
  restaurant: '#1971c2',
  services: '#868e96',
}

onMounted(() => {
  map = L.map(container.value!).setView([40.4168, -3.7038], 6)
  // Sin el prefijo "Leaflet" (opcional); el crédito a OSM sí es obligatorio por su licencia
  map.attributionControl.setPrefix(false)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>',
  }).addTo(map)
  routeLayer.addTo(map)
  placesLayer.addTo(map)
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
})

// Dibuja la ruta y los puntos de origen/destino
watch(
  () => trip.route,
  (route) => {
    routeLayer.clearLayers()
    if (!map || !route) return
    const line = L.polyline(
      route.path.map((p) => [p.lat, p.lng] as L.LatLngTuple),
      { color: '#d9480f', weight: 5 },
    ).addTo(routeLayer)
    if (trip.origin) L.marker([trip.origin.lat, trip.origin.lng]).bindPopup('Origen').addTo(routeLayer)
    if (trip.destination)
      L.marker([trip.destination.lat, trip.destination.lng]).bindPopup('Destino').addTo(routeLayer)
    map.fitBounds(line.getBounds(), { padding: [30, 30] })
  },
)

// Dibuja los bares/restaurantes encontrados
watch(
  () => trip.places,
  (places) => {
    placesLayer.clearLayers()
    markers.clear()
    for (const place of places) {
      const marker = L.circleMarker([place.position.lat, place.position.lng], {
        radius: 7,
        color: '#fff',
        weight: 2,
        fillColor: MARKER_COLORS[place.type] ?? '#e8590c',
        fillOpacity: 0.9,
      })
        .bindPopup(popupHtml(place))
        .on('click', () => (trip.selectedPlaceId = place.id))
        .addTo(placesLayer)
      markers.set(place.id, marker)
    }
  },
)

// Centra el mapa en el sitio seleccionado desde la lista
watch(
  () => trip.selectedPlaceId,
  (id) => {
    const marker = id ? markers.get(id) : undefined
    if (!map || !marker) return
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15))
    marker.openPopup()
  },
)

/** Globo del marcador: nombre, área de servicio y, si los hay, rasgos y horario */
function popupHtml(place: Place) {
  const d = describePlace(place)
  const lines = [`<strong>${escapeHtml(place.name)}</strong>`, escapeHtml(place.serviceArea)]
  if (d.features.length) lines.push(`<small>${escapeHtml(d.features.join(' · '))}</small>`)
  if (d.openingHours) lines.push(`<small>🕒 ${escapeHtml(d.openingHours)}</small>`)
  return lines.join('<br>')
}

function escapeHtml(text: string) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}
</script>

<template>
  <div ref="container" class="map"></div>
</template>

<style scoped>
.map {
  width: 100%;
  height: 100%;
}

/* La atribución la crea Leaflet dentro del mapa: hace falta :deep para darle estilo */
@media (max-width: 720px) {
  .map :deep(.leaflet-control-attribution) {
    font-size: 9px;
    line-height: 1.4;
    padding: 0 4px;
    background: rgb(255 255 255 / 0.55);
    border-top-left-radius: 4px;
  }
  /* El panel de resultados monta 14 px sobre el mapa: sube los controles inferiores para que no queden tapados */
  .map :deep(.leaflet-bottom) {
    bottom: 14px;
  }
}
</style>
