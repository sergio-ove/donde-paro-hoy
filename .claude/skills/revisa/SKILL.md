---
name: revisa
description: Revisa con el agente revisor-vue-ts los archivos .ts y .vue de src/ modificados desde el último commit y propone arreglos.
argument-hint: "[archivo o carpeta opcional]"
disable-model-invocation: true
---

Revisa el código de este proyecto con el agente `revisor-vue-ts`.

1. Decide qué revisar:
   - Si después de /revisa viene algo, revisa solo eso: $ARGUMENTS
   - Si no, revisa los archivos `.ts` y `.vue` de `src/` modificados respecto al último commit:
     los que salen en `git diff --name-only HEAD -- src` y los nuevos sin seguimiento
     (`git ls-files --others --exclude-standard src`), quedándote solo con `.ts` y `.vue`.
     Si no hay ninguno, dímelo y para.
2. Lanza el agente `revisor-vue-ts` con la lista de archivos. Indícale que en los `.ts`
   (servicios, store, utilidades) se fije sobre todo en errores, casos límite, tipos y
   manejo de peticiones.
3. Antes de enseñarme el informe, comprueba en el código los hallazgos de gravedad alta y
   media, y descarta los que no se sostengan.
4. Enséñame un resumen corto en español: primero lo urgente, cada punto con `archivo:línea`.
5. No cambies nada: al final pregúntame qué quiero que arregle.
