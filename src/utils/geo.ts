import type { LatLng } from '@/types'

const EARTH_RADIUS_KM = 6371

const toRad = (deg: number) => (deg * Math.PI) / 180

/** Distancia en km entre dos puntos (fórmula de haversine). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

export interface SamplePoint extends LatLng {
  /** km acumulados desde el inicio de la polilínea */
  km: number
}

/** Devuelve puntos de la polilínea separados aproximadamente cada `stepKm` km. */
export function samplePath(path: LatLng[], stepKm: number): SamplePoint[] {
  if (path.length === 0) return []
  const first = path[0]!
  const samples: SamplePoint[] = [{ ...first, km: 0 }]
  let acc = 0
  let sinceLast = 0
  for (let i = 1; i < path.length; i++) {
    const seg = haversineKm(path[i - 1]!, path[i]!)
    acc += seg
    sinceLast += seg
    if (sinceLast >= stepKm) {
      samples.push({ ...path[i]!, km: acc })
      sinceLast = 0
    }
  }
  const last = path[path.length - 1]!
  if (sinceLast > 0) samples.push({ ...last, km: acc })
  return samples
}

/** km aproximados desde el origen: los del punto muestreado más cercano. */
export function nearestSampleKm(point: LatLng, samples: SamplePoint[]): number {
  let best = Infinity
  let km = 0
  for (const s of samples) {
    const d = haversineKm(point, s)
    if (d < best) {
      best = d
      km = s.km
    }
  }
  return km
}
