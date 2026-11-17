// Lado WEB. Defensa en profundidad del túnel 3D.
// @expo/dom-webview no admite onShouldStartLoadWithRequest ni originWhitelist, así que la regla
// se aplica dentro de la página: la escena solo puede pedir recursos de su propio origen
// (el bundle y car.glb), blob:/data: (texturas del GLB) y file: (build embebida).
// Cualquier otra URL (p. ej. los CDN que drei menciona en funciones que no usamos) se rechaza.

const PROTOCOLOS_LOCALES = new Set(['blob:', 'data:', 'file:']);

function urlDe(entrada: RequestInfo | URL): URL {
  const texto = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
  return new URL(texto, window.location.href);
}

export function esPermitida(url: URL, origenPagina: string): boolean {
  return PROTOCOLOS_LOCALES.has(url.protocol) || url.origin === origenPagina;
}

export function instalarGuardiaRed(): void {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  const fetchOriginal = window.fetch.bind(window);
  const origen = window.location.origin;

  window.fetch = (entrada, init) => {
    const url = urlDe(entrada);
    if (!esPermitida(url, origen)) {
      console.warn('[escena3d] petición bloqueada a', url.origin);
      return Promise.reject(new Error(`Red bloqueada: ${url.origin}`));
    }
    return fetchOriginal(entrada, init);
  };
  // La escena nunca abre ventanas ni navega a otras páginas.
  window.open = () => null;
}
