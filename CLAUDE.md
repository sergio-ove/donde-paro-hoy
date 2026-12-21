# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

"¿Dónde paro hoy?": SPA con Vue 3 + TypeScript + Vite que, dado un origen y un destino, calcula la ruta en coche y recomienda bares y restaurantes cercanos. Los textos de la interfaz, los comentarios y el README están en español; mantén esa convención.

## Comandos

```bash
npm run dev      # servidor de desarrollo de Vite
npm run build    # vue-tsc -b (comprobación de tipos) + vite build; úsalo como paso de verificación
npm run preview  # sirve el build de producción
```

Todavía no hay test runner ni linter configurados.

## Arquitectura

El flujo de datos es una única cadena que orquesta el store de Pinia `src/stores/trip.ts` (`planTrip()`):

1. `services/geocoding.ts`: texto de origen/destino → coordenadas (Nominatim).
2. `services/routing.ts`: coordenadas → `RouteResult` con la polilínea completa (OSRM, `geometries=geojson`; OSRM/GeoJSON usan `[lng, lat]`, que aquí se convierte a `{lat, lng}`).
3. `services/places.ts`: solo recomienda sitios **en áreas de servicio** (`highway=services`), para que las paradas estén a pie de carretera. Simplifica la polilínea (`utils/geo.ts#samplePath`, máx. 400 vértices) y envía **una sola** consulta a Overpass: `around:` sobre la línea completa busca las áreas y un `foreach` emite cada área seguida de sus locales (`amenity` a ≤150 m de ella). El parser depende de ese orden para asociar cada local a su área. Las áreas sin locales en OSM se devuelven como sitio de tipo `services`. No se usa `highway=rest_area` porque en ciudades hay plazas etiquetadas así que cuelan locales urbanos. Todo se anota con `kmFromStart` (vértice más cercano) para ordenar.

Los componentes solo leen y escriben en el store: `TripForm` edita búsquedas y filtros y llama a `planTrip`; `MapView` observa `route`, `places` y `selectedPlaceId` y actualiza Leaflet de forma imperativa (sin librería envoltorio para Vue); `PlaceList` muestra `places` y fija `selectedPlaceId`. Los tipos compartidos están en `src/types/index.ts`.

## Servicios externos y configuración

- Todos los endpoints salen de `src/config.ts` y se pueden sobrescribir con `.env` (ver `.env.example`, tipado en `src/env.d.ts`). `VITE_OVERPASS_URLS` es una lista separada por comas: `queryOverpass` prueba cada servidor en orden hasta que uno devuelve JSON válido, porque las instancias públicas de Overpass devuelven a menudo 429/502/406 o páginas de error HTML con estado 200.
- Los servidores públicos de OSM tienen límites de uso (Nominatim ≈1 petición/s); no añadas peticiones por cada punto: agrúpalas en una sola consulta a Overpass.
- La red de desarrollo intercepta TLS: los scripts de Node que llamen a estas APIs necesitan `node --use-system-ca`. Los mirrors de Overpass rechazan peticiones sin un `User-Agent` significativo (el navegador ya lo envía).

## Convenciones

- Alias `@/` → `src/` (configurado tanto en `vite.config.ts` como en `tsconfig.app.json`).
- TypeScript estricto con `noUnusedLocals`/`noUnusedParameters` y `erasableSyntaxOnly` (sin enums, namespaces ni parameter properties).
