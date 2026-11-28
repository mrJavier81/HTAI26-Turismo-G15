// Anuncios para el lector de pantalla, sin mover el foco (WCAG 4.1.3).
//
// Escribe en la región aria-live global que pinta <RegionAnuncios />. Úsalo
// para lo que cambia sin que la persona lo pida: «Captura guardada», un aviso
// nuevo… Lo que se anuncia también tiene que verse escrito en la pantalla.

let region: HTMLElement | null = null;
let temporizador: ReturnType<typeof setTimeout> | undefined;

/** La llama <RegionAnuncios /> al montarse y al desmontarse. */
export function registrarRegion(elemento: HTMLElement | null): void {
  region = elemento;
}

/**
 * Anuncia `texto` por la región aria-live.
 *
 * Vacía la región y escribe el texto un instante después: así los lectores de
 * pantalla leen también un mensaje repetido.
 */
export function anunciar(texto: string): void {
  const destino = region;
  if (!destino) return;
  clearTimeout(temporizador);
  destino.textContent = "";
  temporizador = setTimeout(() => {
    destino.textContent = texto;
  }, 100);
}
