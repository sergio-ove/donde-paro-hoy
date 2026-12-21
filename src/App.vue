<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="brand">🍻 ¿Dónde paro hoy?</RouterLink>
    <nav>
      <RouterLink to="/">Inicio</RouterLink>
      <RouterLink to="/about">Acerca de</RouterLink>
    </nav>
  </header>
  <main class="app-main">
    <RouterView />
  </main>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1.25rem;
  /* En Android/iOS la app va de borde a borde: deja sitio a la barra de estado */
  padding-top: calc(0.75rem + env(safe-area-inset-top));
  border-bottom: 1px solid var(--border);
}
@media (max-width: 720px) {
  .app-header {
    padding-inline: 1rem;
  }
  .brand {
    font-size: 1rem;
  }
}
.brand {
  font-weight: 700;
  font-size: 1.15rem;
  color: var(--text-h);
}
nav {
  display: flex;
  gap: 1rem;
}
.app-main {
  flex: 1;
  min-height: 0;
  overflow-y: auto; /* páginas largas (p. ej. Acerca de) hacen scroll aquí */
}
</style>
