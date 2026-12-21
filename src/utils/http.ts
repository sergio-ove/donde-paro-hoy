/**
 * `fetch` que, si falla la conexión (red caída, proxy, CORS…), lanza un error que nombra
 * el servicio en lugar del genérico "Failed to fetch" del navegador.
 */
export async function fetchFrom(service: string, input: string | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e // cancelaciones: se propagan tal cual
    throw new Error(`No se pudo conectar con ${service}`, { cause: e })
  }
}
