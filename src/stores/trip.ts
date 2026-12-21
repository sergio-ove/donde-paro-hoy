import { defineStore } from 'pinia'
import { ref } from 'vue'
import { geocode } from '@/services/geocoding'
import { findPlacesAlongRoute } from '@/services/places'
import { getRoute } from '@/services/routing'
import type { Location, Place, RouteResult, SearchFilters } from '@/types'

export const useTripStore = defineStore('trip', () => {
  const originQuery = ref('')
  const destinationQuery = ref('')
  /** Lugar elegido en el autocompletado; si es null se geocodifica el texto escrito */
  const originChoice = ref<Location | null>(null)
  const destinationChoice = ref<Location | null>(null)
  const filters = ref<SearchFilters>({ types: ['bar', 'restaurant'], radius: 300 })

  const origin = ref<Location | null>(null)
  const destination = ref<Location | null>(null)
  const route = ref<RouteResult | null>(null)
  const places = ref<Place[]>([])
  const selectedPlaceId = ref<string | null>(null)

  const loading = ref(false)
  const error = ref<string | null>(null)

  async function planTrip() {
    loading.value = true
    error.value = null
    places.value = []
    route.value = null
    selectedPlaceId.value = null
    try {
      // Si se eligió una sugerencia ya tenemos sus coordenadas; si no, se busca el texto
      const [from, to] = await Promise.all([
        originChoice.value ?? geocode(originQuery.value),
        destinationChoice.value ?? geocode(destinationQuery.value),
      ])
      origin.value = from
      destination.value = to
      route.value = await getRoute(from, to)
      places.value = await findPlacesAlongRoute(route.value, filters.value)
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  return {
    originQuery,
    destinationQuery,
    originChoice,
    destinationChoice,
    filters,
    origin,
    destination,
    route,
    places,
    selectedPlaceId,
    loading,
    error,
    planTrip,
  }
})
