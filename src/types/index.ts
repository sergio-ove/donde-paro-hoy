export interface LatLng {
  lat: number
  lng: number
}

export interface Location extends LatLng {
  label: string
}

export type PlaceType = 'bar' | 'pub' | 'restaurant' | 'cafe' | 'fast_food'

export interface Place {
  id: string
  name: string
  type: PlaceType
  position: LatLng
  /** Distancia aproximada (km) a lo largo de la ruta desde el origen */
  kmFromStart: number
  tags: Record<string, string>
}

export interface RouteResult {
  /** Polilínea de la ruta como lista de coordenadas */
  path: LatLng[]
  /** Distancia total en metros */
  distance: number
  /** Duración total en segundos */
  duration: number
}

export interface SearchFilters {
  types: PlaceType[]
  /** Radio de búsqueda alrededor de la ruta, en metros */
  radius: number
}
