import type { Location } from '@/types'
import { suggestPlaces } from './autocomplete'

/**
 * Convierte un texto (p. ej. "Toledo") en coordenadas: usa la primera sugerencia de Photon.
 * Solo se llama cuando el usuario escribe sin elegir una sugerencia del autocompletado.
 */
export async function geocode(query: string): Promise<Location> {
  const [first] = await suggestPlaces(query)
  if (!first) throw new Error(`No se encontró "${query}" en España`)
  return { lat: first.lat, lng: first.lng, label: first.label }
}
