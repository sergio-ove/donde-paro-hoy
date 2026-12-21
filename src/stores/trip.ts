import { defineStore } from 'pinia'
import { ref } from 'vue'
import { geocode } from '@/services/geocoding'
import { findPlacesAlongRoute } from '@/services/places'
import { getRoute } from '@/services/routing'
import type { Location, Place, RouteResult, SearchFilters } from '@/types'

export const useTripStore = defineStore('trip', () => {
  const originQuery = ref('')
  const destinationQuery = ref('')
  const filters = ref<SearchFilters>({ types: ['bar', 'restaurant'], radius: 500 })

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
      const [from, to] = await Promise.all([
        geocode(originQuery.value),
        geocode(destinationQuery.value),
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
