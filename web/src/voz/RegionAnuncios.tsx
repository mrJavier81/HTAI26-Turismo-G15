import { registrarRegion } from "./anunciar";

/** La región aria-live global. Va una sola vez, en el marco de la app. */
export function RegionAnuncios() {
  return (
    <div
      ref={registrarRegion}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="solo-lector"
    />
  );
}
