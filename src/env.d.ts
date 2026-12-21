/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NOMINATIM_URL?: string
  readonly VITE_OSRM_URL?: string
  /** Lista separada por comas */
  readonly VITE_OVERPASS_URLS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
