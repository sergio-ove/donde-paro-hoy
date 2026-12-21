import { config } from '@/config'
import type { LatLng, RouteResult } from '@/types'
import { fetchFrom } from '@/utils/http'

interface OsrmResponse {
  code: string
  message?: string
  routes: {
    distance: number
    duration: number
    geometry: { coordinates: [number, number][] }
  }[]
}

/** Calcula la ruta en coche entre dos puntos usando OSRM. */
export async function getRoute(from: LatLng, to: LatLng): Promise<RouteResult> {
  const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`
  const url = new URL(`/route/v1/driving/${coords}`, config.osrmUrl)
  url.search = new URLSearchParams({ overview: 'full', geometries: 'geojson' }).toString()

  const res = await fetchFrom('el servicio de rutas (OSRM)', url)
  if (!res.ok) throw new Error(`Error calculando la ruta (${res.status})`)

  const data = (await res.json()) as OsrmResponse
  const route = data.routes[0]
  if (data.code !== 'Ok' || !route) throw new Error(data.message ?? 'No se encontró ruta')

  return {
    path: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
    distance: route.distance,
    duration: route.duration,
  }
}
