/**
 * Un fallo al hablar con la API. Las dos implementaciones del cliente lanzan
 * este error, para que las pantallas lo traten igual con mock o sin él.
 *
 * - `estado`: el código HTTP; 0 si no hubo respuesta (sin red, API parada).
 * - `detail`: la frase legible que manda la API.
 * - `bloqueos`: solo al cerrar una intervención que no se puede cerrar (409).
 */
export class FalloApi extends Error {
  readonly estado: number;
  readonly detail: string;
  readonly bloqueos: string[];

  constructor(estado: number, detail: string, bloqueos: string[] = []) {
    super(detail);
    this.name = "FalloApi";
    this.estado = estado;
    this.detail = detail;
    this.bloqueos = bloqueos;
  }
}
