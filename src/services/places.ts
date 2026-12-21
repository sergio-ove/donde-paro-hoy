import { config } from '@/config'
import type { Place, PlaceType, RouteResult, SearchFilters } from '@/types'
import { nearestSampleKm, samplePath } from '@/utils/geo'

interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

/** Máximo de puntos de muestreo para no saturar Overpass en rutas largas. */
const MAX_SAMPLES = 40

/** Busca bares/restaurantes a menos de `filters.radius` metros de la ruta. */
export async function findPlacesAlongRoute(
  route: RouteResult,
  filters: SearchFilters,
): Promise<Place[]> {
  if (filters.types.length === 0) return []

  const totalKm = route.distance / 1000
  const stepKm = Math.max(filters.radius / 1000, totalKm / MAX_SAMPLES)
  const samples = samplePath(route.path, stepKm)

  const amenity = filters.types.join('|')
  const r = filters.radius
  const clauses = samples
    .map((s) => `nwr(around:${r},${s.lat},${s.lng})["amenity"~"^(${amenity})$"]["name"];`)
    .join('\n')
  const query = `[out:json][timeout:25];(\n${clauses}\n);out center tags;`

  const data = await queryOverpass(query)

  const seen = new Set<string>()
  const places: Place[] = []
  for (const el of data.elements) {
    const id = `${el.type}/${el.id}`
    const lat = el.lat ?? el.center?.lat
    const lng = el.lon ?? el.center?.lon
    if (seen.has(id) || lat === undefined || lng === undefined || !el.tags) continue
    seen.add(id)
    const position = { lat, lng }
    places.push({
      id,
      name: el.tags.name ?? 'Sin nombre',
      type: el.tags.amenity as PlaceType,
      position,
      kmFromStart: nearestSampleKm(position, samples),
      tags: el.tags,
    })
  }

  return places.sort((a, b) => a.kmFromStart - b.kmFromStart)
}

/** Lanza la consulta probando cada servidor Overpass hasta que uno devuelva JSON válido. */
async function queryOverpass(query: string): Promise<{ elements: OverpassElement[] }> {
  const errors: string[] = []
  for (const url of config.overpassUrls) {
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = JSON.parse(await res.text()) as { elements?: OverpassElement[] }
      if (!Array.isArray(data.elements)) throw new Error('respuesta inesperada')
      return { elements: data.elements }
    } catch (e) {
      errors.push(`${new URL(url).host}: ${e instanceof Error ? e.message : e}`)
    }
  }
  throw new Error(`No se pudieron buscar lugares (${errors.join('; ')})`)
}
