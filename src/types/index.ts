export interface LatLng {
  lat: number
  lng: number
}

export interface Location extends LatLng {
  label: string
}

/** Tipos de local que se pueden filtrar (valores de `amenity` en OSM) */
export type PlaceType = 'bar' | 'pub' | 'restaurant' | 'cafe' | 'fast_food'

/** `services` = área de servicio sin locales registrados en OSM */
export type PlaceKind = PlaceType | 'services'

export interface Place {
  id: string
  name: string
  type: PlaceKind
  /** Nombre del área de servicio en la que está el local */
  serviceArea: string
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
  /** Distancia máxima entre la ruta y el área de servicio, en metros */
  radius: number
}
