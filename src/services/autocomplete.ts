import { config } from '@/config'
import type { Location } from '@/types'
import { fetchFrom } from '@/utils/http'

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: {
    osm_id: number
    osm_type: string
    osm_value: string
    name?: string
    county?: string
    state?: string
    countrycode?: string
  }
}

export interface Suggestion extends Location {
  id: string
  /** Nombre del lugar, p. ej. "Toledo" */
  name: string
  /** Contexto para distinguir homónimos, p. ej. "Toledo · Castilla-La Mancha" */
  detail: string
}

/** Rectángulo que cubre España peninsular, Baleares y Canarias (incluye algo de países vecinos). */
const SPAIN_BBOX = '-18.5,27.5,4.5,43.9'
/** Divisiones administrativas grandes: su punto central no sirve como origen/destino. */
const EXCLUDED_KINDS = new Set(['country', 'state', 'region', 'province'])
const MAX_SUGGESTIONS = 5

/**
 * Sugerencias de topónimos españoles (ciudades, pueblos, localidades) para un texto parcial.
 * Usa Photon, que a diferencia de Nominatim sí permite búsquedas mientras se escribe.
 */
export async function suggestPlaces(query: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const url = new URL('/api/', config.photonUrl)
  url.search = new URLSearchParams({
    q: query,
    limit: '10', // se piden de más porque luego se filtran los de fuera de España
    osm_tag: 'place', // solo lugares habitados, sin calles ni comercios
    bbox: SPAIN_BBOX,
  }).toString()

  const res = await fetchFrom('el buscador de lugares (Photon)', url, { signal })
  if (!res.ok) throw new Error(`Error buscando lugares en Photon (${res.status})`)
  const data = (await res.json()) as { features: PhotonFeature[] }

  const suggestions = data.features
    .filter((f) => f.properties.countrycode === 'ES' && !EXCLUDED_KINDS.has(f.properties.osm_value))
    .map((f) => {
      const { name = query, county, state, osm_type, osm_id } = f.properties
      const [lng, lat] = f.geometry.coordinates
      // Evita "Toledo · Toledo · Castilla-La Mancha" cuando la comarca/provincia se llama igual
      const context = [county, state].filter((part, i, all) => part && part !== name && all.indexOf(part) === i)
      const detail = context.join(' · ')
      return {
        id: `${osm_type}/${osm_id}`,
        name,
        detail,
        label: detail ? `${name}, ${detail}` : name,
        lat,
        lng,
      }
    })

  // OSM a veces tiene varios puntos para el mismo lugar: se deja uno por etiqueta
  const seen = new Set<string>()
  return suggestions
    .filter((s) => !seen.has(s.label) && seen.add(s.label))
    .slice(0, MAX_SUGGESTIONS)
}
