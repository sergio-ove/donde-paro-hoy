import type { Place } from '@/types'

/** Descripción legible de un sitio montada a partir de sus etiquetas de OpenStreetMap. */
export interface PlaceDescription {
  /** Texto libre que algún mapeador escribió en OSM (`description`), si existe */
  text?: string
  /** Rasgos cortos para mostrar como etiquetas: "Cocina española", "Terraza"… */
  features: string[]
  address?: string
  openingHours?: string
  phone?: string
  /** Solo URLs http(s), para no meter enlaces raros en la página */
  website?: string
}

const CUISINES: Record<string, string> = {
  spanish: 'española',
  regional: 'regional',
  local: 'local',
  mediterranean: 'mediterránea',
  tapas: 'tapas',
  burger: 'hamburguesas',
  pizza: 'pizza',
  sandwich: 'bocadillos',
  chicken: 'pollo',
  kebab: 'kebab',
  coffee_shop: 'cafetería',
  seafood: 'marisco',
  fish: 'pescado',
  grill: 'asador',
  barbecue: 'asador',
  steak_house: 'carnes',
  italian: 'italiana',
  chinese: 'china',
  asian: 'asiática',
  mexican: 'mexicana',
  american: 'americana',
  international: 'internacional',
  breakfast: 'desayunos',
  ice_cream: 'helados',
}

const yes = (v?: string) => v === 'yes' || v === 'only'

export function describePlace(place: Place): PlaceDescription {
  const t = place.tags
  const features: string[] = []

  const cuisines = (t.cuisine ?? '')
    .split(';')
    .map((c) => c.trim())
    .filter((c) => c && c !== 'yes') // algunos mapeadores ponen cuisine=yes, que no dice nada
  if (cuisines.length) {
    features.push(`Cocina ${cuisines.map((c) => CUISINES[c] ?? c.replace(/_/g, ' ')).join(', ')}`)
  }
  if (yes(t.outdoor_seating)) features.push('Terraza')
  if (yes(t.takeaway)) features.push('Para llevar')
  if (yes(t['diet:vegetarian']) || yes(t['diet:vegan'])) features.push('Opción vegetariana')
  if (t.wheelchair === 'yes') features.push('Accesible')
  else if (t.wheelchair === 'limited') features.push('Accesibilidad parcial')
  if (yes(t.toilets)) features.push('Aseos')
  if (t.internet_access && t.internet_access !== 'no') features.push('Wifi')
  if (yes(t.air_conditioning)) features.push('Aire acondicionado')
  if (yes(t['payment:credit_cards']) || yes(t['payment:debit_cards'])) features.push('Pago con tarjeta')
  if (t.opening_hours === '24/7') features.push('Abierto 24 h')

  return {
    text: t['description:es'] ?? t.description,
    features,
    address: formatAddress(t),
    openingHours: t.opening_hours && t.opening_hours !== '24/7' ? formatHours(t.opening_hours) : undefined,
    phone: t.phone ?? t['contact:phone'],
    website: safeUrl(t.website ?? t['contact:website']),
  }
}

function formatAddress(t: Record<string, string>): string | undefined {
  let street = t['addr:street']
  // En carreteras suele venir el punto kilométrico en addr:milestone
  if (street && t['addr:milestone'] && !/km/i.test(street)) street += `, km ${t['addr:milestone']}`
  const parts = [street, t['addr:city']].filter(Boolean)
  return parts.length ? parts.join(' · ') : undefined
}

const DAYS: Record<string, string> = { Mo: 'L', Tu: 'M', We: 'X', Th: 'J', Fr: 'V', Sa: 'S', Su: 'D', PH: 'festivos' }

/** Pasa el formato de OSM ("Mo-Fr 07:00-23:00; Sa off") a algo más legible en español */
function formatHours(value: string): string {
  return value
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DAYS[d]!)
    .replace(/\boff\b/g, 'cerrado')
    .replace(/;\s*/g, ' · ')
}

function safeUrl(value?: string): string | undefined {
  if (!value) return undefined
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`
  try {
    return new URL(url).protocol.startsWith('http') ? url : undefined
  } catch {
    return undefined
  }
}

/** Versión corta del dominio para mostrar en el enlace: "elsalerotorija.es" */
export function displayHost(url: string): string {
  return new URL(url).host.replace(/^www\./, '')
}
