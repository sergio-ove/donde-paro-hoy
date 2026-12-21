import { config } from '@/config'
import type { Location } from '@/types'

interface NominatimResult {
  lat: string
  lon: string
  display_name: string
}

/** Convierte un texto (ciudad, dirección…) en coordenadas usando Nominatim. */
export async function geocode(query: string): Promise<Location> {
  const url = new URL('/search', config.nominatimUrl)
  url.search = new URLSearchParams({ q: query, format: 'json', limit: '1' }).toString()

  const res = await fetch(url, { headers: { 'Accept-Language': 'es' } })
  if (!res.ok) throw new Error(`Error de geocodificación (${res.status})`)

  const data = (await res.json()) as NominatimResult[]
  const first = data[0]
  if (!first) throw new Error(`No se encontró "${query}"`)

  return { lat: Number(first.lat), lng: Number(first.lon), label: first.display_name }
}
