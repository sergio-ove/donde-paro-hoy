<script setup lang="ts">
import MapView from '@/components/MapView.vue'
import PlaceList from '@/components/PlaceList.vue'
import TripForm from '@/components/TripForm.vue'
</script>

<template>
  <div class="home">
    <aside class="sidebar">
      <TripForm />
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
@media (max-width: 720px) {
  .home {
    grid-template-columns: 1fr;
    grid-template-rows: 55vh auto;
  }
  .map-area {
    order: -1;
  }
}
</style>
