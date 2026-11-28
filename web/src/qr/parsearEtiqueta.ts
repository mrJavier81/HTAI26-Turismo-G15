export type EtiquetaQR =
  | { habitacion: string; tipo: "puerta"; id: null }
  | { habitacion: string; tipo: "zona" | "paso"; id: string };

export function parsearEtiqueta(texto: string): EtiquetaQR | null {
  try {
    const url = new URL(texto.trim());
    const local =
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return url.protocol === "https:" || local
      ? parsearRutaEtiqueta(url.pathname)
      : null;
  } catch {
    return null;
  }
}

export function parsearRutaEtiqueta(ruta: string): EtiquetaQR | null {
  const puerta = /^\/q\/(\d+)\/puerta$/.exec(ruta);
  if (puerta) return { habitacion: puerta[1], tipo: "puerta", id: null };

  const ubicacion =
    /^\/q\/(\d+)\/(zona|paso)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(ruta);
  if (!ubicacion) return null;

  const [, habitacion, tipo, id] = ubicacion;
  return { habitacion, tipo: tipo === "zona" ? "zona" : "paso", id };
}
