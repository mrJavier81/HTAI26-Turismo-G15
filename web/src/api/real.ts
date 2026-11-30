// El cliente que habla con la API de verdad (VITE_API_URL).

import type { ClienteApi } from "./cliente";
import { FalloApi } from "./errores";
import { guardarCodigoEstancia, leerCodigoEstancia, leerRol } from "./sesion";

type Metodo = "GET" | "POST" | "PUT" | "DELETE";

const SIN_CONEXION =
  "No hay conexión con el servidor. Comprueba la red y vuelve a intentarlo.";

/** Escapa cada trozo variable de una ruta: `ruta\`/estancias/${id}\``. */
function ruta(partes: TemplateStringsArray, ...valores: string[]): string {
  return partes.reduce(
    (acumulado, parte, i) =>
      acumulado +
      parte +
      (i < valores.length ? encodeURIComponent(valores[i]) : ""),
    "",
  );
}

/** Las cabeceras de quién llama: X-Rol siempre y, si es el huésped, su código. */
export function cabecerasDeSesion(): Record<string, string> {
  const cabeceras: Record<string, string> = {};
  const rol = leerRol();
  if (rol) cabeceras["X-Rol"] = rol;
  const codigo = leerCodigoEstancia();
  if (rol === "huesped" && codigo) cabeceras["X-Codigo-Estancia"] = codigo;
  return cabeceras;
}

export function crearClienteReal(
  base: string,
  hacerFetch: typeof fetch = (...args) => fetch(...args),
): ClienteApi {
  const raiz = base.replace(/\/+$/, "");

  async function pedir<T>(
    metodo: Metodo,
    camino: string,
    cuerpo?: unknown,
  ): Promise<T> {
    const cabeceras: Record<string, string> = {
      Accept: "application/json",
      ...cabecerasDeSesion(),
    };
    if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json";

    let respuesta: Response;
    try {
      respuesta = await hacerFetch(raiz + camino, {
        method: metodo,
        headers: cabeceras,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      });
    } catch {
      throw new FalloApi(0, SIN_CONEXION);
    }

    if (!respuesta.ok) {
      const error = await respuesta.json().catch(() => null);
      const detail =
        typeof error?.detail === "string"
          ? error.detail
          : `El servidor ha respondido con un error ${respuesta.status}.`;
      throw new FalloApi(respuesta.status, detail, error?.bloqueos ?? []);
    }

    if (respuesta.status === 204) return undefined as T;
    return (await respuesta.json()) as T;
  }

  return {
    salud: () => pedir("GET", "/salud"),
    habitacion: (habitacionId) =>
      pedir("GET", ruta`/habitaciones/${habitacionId}`),
    vincular: async (codigo) => {
      const respuesta = await pedir<
        Awaited<ReturnType<ClienteApi["vincular"]>>
      >("POST", "/estancias/vincular", { codigo });
      guardarCodigoEstancia(codigo);
      return respuesta;
    },
    estado: (estanciaId) => pedir("GET", ruta`/estancias/${estanciaId}/estado`),
    consentimiento: (estanciaId, cuerpo) =>
      pedir("PUT", ruta`/estancias/${estanciaId}/consentimiento`, cuerpo),
    borrarDatos: (estanciaId) =>
      pedir("DELETE", ruta`/estancias/${estanciaId}/datos`),
    ficha: (habitacionId) =>
      pedir("GET", ruta`/habitaciones/${habitacionId}/ficha`),
    reiniciar: () => pedir("POST", "/dev/reiniciar"),

    crearIntervencion: (estanciaId, cuerpo = {}) =>
      pedir("POST", ruta`/estancias/${estanciaId}/intervenciones`, cuerpo),
    capturarEntrada: (intervencionId, zonaId, cuerpo) =>
      pedir(
        "PUT",
        ruta`/intervenciones/${intervencionId}/entrada/${zonaId}`,
        cuerpo,
      ),
    fijarEntrada: (intervencionId) =>
      pedir("POST", ruta`/intervenciones/${intervencionId}/entrada/fijar`),
    capturarSalida: (intervencionId, zonaId, cuerpo) =>
      pedir(
        "PUT",
        ruta`/intervenciones/${intervencionId}/salida/${zonaId}`,
        cuerpo,
      ),
    marcarPaso: (intervencionId, pasoId, cuerpo) =>
      pedir(
        "PUT",
        ruta`/intervenciones/${intervencionId}/pasos/${pasoId}`,
        cuerpo,
      ),
    confirmar: (intervencionId, cuerpo) =>
      pedir(
        "POST",
        ruta`/intervenciones/${intervencionId}/confirmaciones`,
        cuerpo,
      ),
    checklist: (intervencionId) =>
      pedir("GET", ruta`/intervenciones/${intervencionId}/checklist`),
    cerrar: (intervencionId, cuerpo) =>
      pedir("POST", ruta`/intervenciones/${intervencionId}/cerrar`, cuerpo),

    avisos: (estanciaId, desde) =>
      pedir(
        "GET",
        ruta`/estancias/${estanciaId}/avisos` +
          (desde ? `?desde=${encodeURIComponent(desde)}` : ""),
      ),

    perfil: (estanciaId) => pedir("GET", ruta`/estancias/${estanciaId}/perfil`),
    guardarPerfil: (estanciaId, perfil) =>
      pedir("PUT", ruta`/estancias/${estanciaId}/perfil`, perfil),
    deshacerAviso: (avisoId) =>
      pedir("POST", ruta`/avisos/${avisoId}/deshacer`),
    checkout: (estanciaId, cuerpo) =>
      pedir("POST", ruta`/estancias/${estanciaId}/checkout`, cuerpo),
    cargarPerfil: (estanciaId, cuerpo) =>
      pedir("POST", ruta`/estancias/${estanciaId}/perfil/cargar`, cuerpo),

    crearEstancia: (cuerpo) => pedir("POST", "/estancias", cuerpo),
    estancias: () => pedir("GET", "/estancias"),
  };
}
