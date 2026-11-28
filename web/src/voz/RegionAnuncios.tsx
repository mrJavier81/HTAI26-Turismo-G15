import { registrarRegion, registrarRegionUrgente } from "./anunciar";

/** Las regiones aria-live globales. Van una sola vez, en el marco de la app. */
export function RegionAnuncios() {
  return (
    <>
      <div
        ref={registrarRegion}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="solo-lector"
      />
      {/* Solo para riesgos y errores: anunciar(texto, { urgente: true }). */}
      <div
        ref={registrarRegionUrgente}
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="solo-lector"
      />
    </>
  );
}
