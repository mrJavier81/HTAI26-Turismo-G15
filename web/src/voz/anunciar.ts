// Anuncios para el lector de pantalla, sin mover el foco (WCAG 4.1.3).
//
// Escribe en las regiones aria-live globales que pinta <RegionAnuncios />.
// Úsalo para lo que cambia sin que la persona lo pida: «Captura guardada», un
// aviso nuevo… Lo que se anuncia también tiene que verse escrito en la
// pantalla. Para lo que oye el huésped, usa `decir` (./decir.ts): además
// lo dice con la voz de la app si está activada.

export interface OpcionesAnuncio {
  /**
   * Para riesgos y errores: va por la región `assertive`, que interrumpe lo
   * que esté leyendo el lector. Lo demás, por la `polite`.
   */
  urgente?: boolean;
}

interface Region {
  elemento: HTMLElement | null;
  temporizador?: ReturnType<typeof setTimeout>;
}

const educada: Region = { elemento: null };
const urgente: Region = { elemento: null };

/** La llama <RegionAnuncios /> al montarse y al desmontarse. */
export function registrarRegion(elemento: HTMLElement | null): void {
  educada.elemento = elemento;
}

/** Como `registrarRegion`, para la región `assertive`. */
export function registrarRegionUrgente(elemento: HTMLElement | null): void {
  urgente.elemento = elemento;
}

/**
 * Anuncia `texto` por la región aria-live.
 *
 * Vacía la región y escribe el texto un instante después: así los lectores de
 * pantalla leen también un mensaje repetido.
 */
export function anunciar(texto: string, opciones: OpcionesAnuncio = {}): void {
  const region = opciones.urgente ? urgente : educada;
  const destino = region.elemento;
  if (!destino) return;
  clearTimeout(region.temporizador);
  destino.textContent = "";
  region.temporizador = setTimeout(() => {
    destino.textContent = texto;
  }, 100);
}

/**
 * Vacía las regiones. Lo llama el marco al cambiar de pantalla: lo anunciado en
 * la anterior no se queda escrito para quien recorre la nueva con el lector de
 * pantalla, que lo encontraría al final como si fuera de ella (SPEC-015).
 *
 * No cancela un anuncio que esté a punto de escribirse: lo que una pantalla
 * anuncia justo antes de pasar a otra, o nada más llegar, se sigue oyendo.
 */
export function limpiarAnuncios(): void {
  for (const region of [educada, urgente]) {
    if (region.elemento) region.elemento.textContent = "";
  }
}
