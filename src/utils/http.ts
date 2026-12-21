/** Tiempo máximo por petición si no se indica otro */
const DEFAULT_TIMEOUT_MS = 15_000

/**
 * `fetch` con tiempo límite que, si falla la conexión (red caída, proxy, CORS…) o el servidor
 * no responde a tiempo, lanza un error que nombra el servicio en lugar del genérico
 * "Failed to fetch" del navegador o de quedarse esperando para siempre.
 *
 * El tiempo límite cubre también la lectura del cuerpo (`res.json()`/`res.text()`).
 */
export async function fetchFrom(
  service: string,
  input: string | URL,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = init
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    return await fetch(input, { ...rest, signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
  } catch (e) {
    if (timeout.aborted) throw new Error(`${service} no respondió en ${timeoutMs / 1000} s`, { cause: e })
    if (e instanceof DOMException && e.name === 'AbortError') throw e // cancelaciones: se propagan tal cual
    throw new Error(`No se pudo conectar con ${service}`, { cause: e })
  }
}
