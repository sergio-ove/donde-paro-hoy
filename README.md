# ¿Dónde paro hoy?

App web que, dado un origen y un destino, calcula el trayecto y recomienda bares y restaurantes cercanos a la ruta.

## Stack

- [Vue 3](https://vuejs.org/) + TypeScript + [Vite](https://vite.dev/)
- [Vue Router](https://router.vuejs.org/) y [Pinia](https://pinia.vuejs.org/)
- [Leaflet](https://leafletjs.com/) con datos de OpenStreetMap:
  - **Nominatim**: geocodificación (texto → coordenadas)
  - **OSRM**: cálculo de rutas
  - **Overpass API**: búsqueda de bares/restaurantes alrededor de la ruta

## Comandos

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo
npm run build    # comprobación de tipos + build de producción
npm run preview  # previsualizar el build
```

## Estructura

```
src/
  components/   TripForm, MapView, PlaceList
  views/        HomeView, AboutView
  stores/       trip.ts (estado del trayecto y acción planTrip)
  services/     geocoding.ts, routing.ts, places.ts (llamadas a APIs)
  utils/        geo.ts (haversine, muestreo de la ruta)
  types/        tipos compartidos
  router/       rutas de la app
```

## Configuración

Los endpoints se pueden cambiar copiando `.env.example` a `.env`.

> Los servidores públicos de OpenStreetMap son gratuitos pero tienen límites de uso
> (p. ej. Nominatim: máx. 1 petición/segundo). Para producción conviene usar instancias
> propias o un proveedor comercial.
