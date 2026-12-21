const list = (value: string | undefined, fallback: string[]) =>
  value ? value.split(',').map((s) => s.trim()).filter(Boolean) : fallback

export const config = {
  /** Photon: geocodificador de OSM para autocompletar y para buscar el texto escrito */
  photonUrl: import.meta.env.VITE_PHOTON_URL ?? 'https://photon.komoot.io',
  osrmUrl: import.meta.env.VITE_OSRM_URL ?? 'https://router.project-osrm.org',
  /** Servidores Overpass, en orden de preferencia: si uno falla se prueba el siguiente. */
  overpassUrls: list(import.meta.env.VITE_OVERPASS_URLS, [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.openstreetmap.fr/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ]),
}
