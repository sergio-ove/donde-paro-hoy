import { config } from '@/config'
import type { LatLng, Place, PlaceType, RouteResult, SearchFilters } from '@/types'
import { nearestSampleKm, samplePath } from '@/utils/geo'
import { fetchFrom } from '@/utils/http'

interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

/** Máximo de vértices de la ruta que se envían a Overpass (limita el tamaño de la consulta). */
const MAX_LINE_POINTS = 400
/** Distancia (m) al contorno del área de servicio dentro de la que se buscan locales. */
const AREA_MARGIN = 150
/** Número máximo de sitios que se devuelven (repartidos a lo largo de la ruta). */
const MAX_RESULTS = 20
/** Tiempo máximo de espera por servidor Overpass antes de probar el siguiente (lo normal son 2-3 s). */
const OVERPASS_TIMEOUT_MS = 20_000

/**
 * Busca bares/restaurantes situados en áreas de servicio (`highway=services`) a menos de
 * `filters.radius` metros de la ruta. Las áreas sin locales registrados se devuelven como
 * un sitio de tipo `services`.
 */
export async function findPlacesAlongRoute(
  route: RouteResult,
  filters: SearchFilters,
): Promise<Place[]> {
  const totalKm = route.distance / 1000
  const line = samplePath(route.path, Math.max(0.3, totalKm / MAX_LINE_POINTS))
  const lineCoords = line.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join(',')

  // Por cada área: primero se emite el área y después los locales que hay en ella
  const amenityQuery = filters.types.length
    ? `nwr(around.s:${AREA_MARGIN})["amenity"~"^(${filters.types.join('|')})$"];\n  out center tags;`
    : ''
  const query = `[out:json][timeout:60];
nwr(around:${filters.radius},${lineCoords})["highway"="services"]->.areas;
foreach.areas->.s(
  .s out center tags;
  ${amenityQuery}
);`

  const data = await queryOverpass(query)

  const places: Place[] = []
  const seen = new Set<string>()
  const emptyAreas: Place[] = []
  let currentArea: Place | null = null
  let currentAreaHasPlaces = false

  const closeArea = () => {
    if (currentArea && !currentAreaHasPlaces) emptyAreas.push(currentArea)
  }

  for (const el of data.elements) {
    const position = elementPosition(el)
    if (!position || !el.tags) continue
    const id = `${el.type}/${el.id}`
    const kmFromStart = nearestSampleKm(position, line)

    if (el.tags.highway === 'services') {
      closeArea()
      const name = el.tags.name ?? 'Área de servicio'
      currentArea = { id, name, type: 'services', serviceArea: name, position, kmFromStart, tags: el.tags }
      currentAreaHasPlaces = false
      continue
    }

    if (!currentArea) continue
    currentAreaHasPlaces = true
    if (seen.has(id)) continue
    seen.add(id)
    places.push({
      id,
      name: el.tags.name ?? currentArea.name,
      type: el.tags.amenity as PlaceType,
      serviceArea: currentArea.name,
      position,
      kmFromStart,
      tags: el.tags,
    })
  }
  closeArea()

  // Las áreas vacías solo se añaden si no hay ya un local a menos de 300 m (p. ej. el área del otro sentido)
  for (const area of emptyAreas) {
    const nearby = places.some((p) => Math.abs(p.kmFromStart - area.kmFromStart) < 0.3)
    if (!nearby && !seen.has(area.id)) {
      seen.add(area.id)
      places.push(area)
    }
  }

  return spreadAlongRoute(places, totalKm, MAX_RESULTS)
}

/**
 * Elige como mucho `max` sitios repartidos por toda la ruta, para no quedarse solo con
 * los más cercanos al origen. Divide la ruta en `max` tramos iguales y, para el centro de
 * cada tramo, toma el sitio libre más cercano (en km). Los locales reales tienen preferencia
 * sobre las áreas de servicio sin locales registrados. Devuelve el resultado ordenado por km.
 */
function spreadAlongRoute(places: Place[], totalKm: number, max: number): Place[] {
  if (places.length <= max) return [...places].sort((a, b) => a.kmFromStart - b.kmFromStart)

  const segmentKm = totalKm / max
  // Penalización: un área vacía solo gana si no hay ningún local a menos de un tramo
  const cost = (p: Place, targetKm: number) =>
    Math.abs(p.kmFromStart - targetKm) + (p.type === 'services' ? segmentKm : 0)

  const remaining = [...places]
  const chosen: Place[] = []
  for (let i = 0; i < max; i++) {
    const targetKm = (i + 0.5) * segmentKm // centro del tramo i
    let best = 0
    for (let j = 1; j < remaining.length; j++) {
      if (cost(remaining[j]!, targetKm) < cost(remaining[best]!, targetKm)) best = j
    }
    chosen.push(...remaining.splice(best, 1))
  }
  return chosen.sort((a, b) => a.kmFromStart - b.kmFromStart)
}

function elementPosition(el: OverpassElement): LatLng | null {
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  return lat === undefined || lng === undefined ? null : { lat, lng }
}

/** Lanza la consulta probando cada servidor Overpass hasta que uno devuelva JSON válido. */
async function queryOverpass(query: string): Promise<{ elements: OverpassElement[] }> {
  const errors: string[] = []
  for (const url of config.overpassUrls) {
    try {
      // Con tiempo límite: si un servidor se cuelga, se pasa al siguiente en vez de esperar sin fin
      const res = await fetchFrom('Overpass', url, {
        method: 'POST',
        body: new URLSearchParams({ data: query }),
        timeoutMs: OVERPASS_TIMEOUT_MS,
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()
      // Overpass a veces responde 200 con una página HTML/XML de error en lugar de JSON
      let data: { elements?: OverpassElement[] }
      try {
        data = JSON.parse(text)
      } catch {
        throw new Error(extractOverpassError(text))
      }
      if (!Array.isArray(data.elements)) throw new Error('respuesta inesperada')
      return { elements: data.elements }
    } catch (e) {
      // Si el tiempo se agota mientras llega la respuesta, el error es un TimeoutError genérico
      const reason =
        e instanceof DOMException && e.name === 'TimeoutError'
          ? 'no respondió a tiempo'
          : e instanceof Error ? e.message : String(e)
      errors.push(`${new URL(url).host}: ${reason}`)
    }
  }
  throw new Error(`No se pudieron buscar lugares (${errors.join('; ')})`)
}

function extractOverpassError(body: string): string {
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const match = text.match(/Error\s*:\s*(.+?)(?:\s{2,}|$)/)
  return match?.[1]?.trim().slice(0, 120) ?? 'respuesta no válida (no es JSON)'
}
