<script setup lang="ts">
import { ref, watch } from 'vue'
import MapView from '@/components/MapView.vue'
import PlaceList from '@/components/PlaceList.vue'
import TripForm from '@/components/TripForm.vue'
import { useTripStore } from '@/stores/trip'

const trip = useTripStore()

/** En móvil el formulario se pliega tras una búsqueda correcta para dejar sitio a los resultados */
const formCollapsed = ref(false)

watch(
  () => trip.loading,
  (loading, wasLoading) => {
    if (wasLoading && !loading && !trip.error && trip.route) formCollapsed.value = true
  },
)
</script>

<template>
  <div class="home">
    <aside class="sidebar" :class="{ collapsed: formCollapsed }">
      <div v-if="formCollapsed" class="trip-bar">
        <span class="trip-bar-text">{{ trip.originQuery }} → {{ trip.destinationQuery }}</span>
        <button type="button" @click="formCollapsed = false">Cambiar</button>
      </div>
      <div class="form-wrap">
        <TripForm />
      </div>
      <PlaceList />
    </aside>
    <section class="map-area">
      <MapView />
    </section>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  grid-template-columns: minmax(280px, 360px) 1fr;
  height: 100%;
}
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1rem;
  overflow-y: auto;
  border-right: 1px solid var(--border);
}
.map-area {
  min-height: 300px;
}
/* La barra resumen solo tiene sentido en móvil; en escritorio el formulario siempre se ve */
.trip-bar {
  display: none;
}

@media (max-width: 720px) {
  .home {
    grid-template-columns: 1fr;
    /* El mapa arriba, el panel abajo; cada uno con su altura y sin scroll de página */
    grid-template-rows: minmax(0, 42%) minmax(0, 1fr);
  }
  .map-area {
    order: -1;
    min-height: 0;
  }
  .sidebar {
    gap: 0.9rem;
    padding: 0.9rem 0.9rem calc(0.9rem + env(safe-area-inset-bottom));
    border-right: none;
    border-top: 1px solid var(--border);
    border-radius: 14px 14px 0 0;
    margin-top: -14px; /* el panel monta un poco sobre el mapa, como una hoja */
    position: relative;
    z-index: 500; /* por encima de los controles de Leaflet */
    background: var(--bg);
    box-shadow: 0 -4px 16px rgb(0 0 0 / 0.12);
    overscroll-behavior: contain;
  }
  .sidebar.collapsed .form-wrap {
    display: none;
  }
  .trip-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem;
    border-radius: 8px;
    background: var(--bg-soft);
  }
  .trip-bar-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    color: var(--text-h);
  }
  .trip-bar button {
    flex-shrink: 0;
    padding: 0.35rem 0.8rem;
    border: 1px solid var(--accent);
    border-radius: 6px;
    background: transparent;
    color: var(--accent);
    font-weight: 600;
  }
}
</style>
