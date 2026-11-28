// Lo que el dispositivo recuerda entre recargas: el rol elegido en la portada
// y, para el huésped, el código de su estancia. El cliente de la API lo manda
// en las cabeceras X-Rol y X-Codigo-Estancia. Al vincular se guarda también la
// estancia (SPEC-013), para saber su id y si el huésped ha dado su consentimiento.
//
// Si el navegador no deja usar localStorage (modo privado, almacenamiento
// bloqueado), se recuerda solo mientras la página está abierta.

import type { Estancia, Rol } from "../contrato/tipos";

export const ROLES: readonly Rol[] = [
  "huesped",
  "recepcion",
  "limpieza",
  "mantenimiento",
];

const CLAVE_ROL = "mi-sitio:rol";
const CLAVE_CODIGO = "mi-sitio:codigo-estancia";
const CLAVE_ESTANCIA = "mi-sitio:estancia";

const enMemoria = new Map<string, string>();
const oyentes = new Set<() => void>();

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return enMemoria.get(clave) ?? null;
  }
}

function escribir(clave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch {
    if (valor === null) enMemoria.delete(clave);
    else enMemoria.set(clave, valor);
  }
  oyentes.forEach((oyente) => oyente());
}

export function esRol(valor: unknown): valor is Rol {
  return ROLES.includes(valor as Rol);
}

export function leerRol(): Rol | null {
  const valor = leer(CLAVE_ROL);
  return esRol(valor) ? valor : null;
}

export function guardarRol(rol: Rol | null): void {
  escribir(CLAVE_ROL, rol);
}

export function leerCodigoEstancia(): string | null {
  return leer(CLAVE_CODIGO);
}

export function guardarCodigoEstancia(codigo: string | null): void {
  escribir(CLAVE_CODIGO, codigo);
}

let ultimaLeida: { texto: string; estancia: Estancia | null } | null = null;

function pareceEstancia(valor: unknown): valor is Estancia {
  if (typeof valor !== "object" || valor === null) return false;
  const v = valor as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.habitacion_id === "string" &&
    (v.consentimiento === null || typeof v.consentimiento === "object")
  );
}

/**
 * La estancia a la que está vinculado este móvil, o null si no lo está.
 *
 * Solo cuenta si también está guardado el código: sin él la API no deja
 * hacer nada. Devuelve el mismo objeto mientras no cambie lo guardado, para
 * que sirva con useSyncExternalStore.
 */
export function leerEstanciaVinculada(): Estancia | null {
  const texto = leer(CLAVE_ESTANCIA);
  if (texto === null || leerCodigoEstancia() === null) return null;
  if (ultimaLeida?.texto === texto) return ultimaLeida.estancia;
  let estancia: Estancia | null = null;
  try {
    const valor: unknown = JSON.parse(texto);
    if (pareceEstancia(valor)) estancia = valor;
  } catch {
    estancia = null;
  }
  ultimaLeida = { texto, estancia };
  return estancia;
}

/** Guarda la estancia que devuelve la API al vincular o al dar el consentimiento. */
export function guardarEstanciaVinculada(estancia: Estancia): void {
  escribir(CLAVE_ESTANCIA, JSON.stringify(estancia));
}

const alDesvincularOyentes = new Set<() => void>();

/**
 * Registra qué hay que olvidar en el móvil cuando se desvincula: al borrar los
 * datos, al no aceptar… Por ejemplo, lo último que se supo de la habitación
 * (SPEC-014). Devuelve la función para dejar de escuchar.
 */
export function alDesvincular(oyente: () => void): () => void {
  alDesvincularOyentes.add(oyente);
  return () => {
    alDesvincularOyentes.delete(oyente);
  };
}

/**
 * Olvida la estancia y su código: el móvil deja de estar vinculado.
 *
 * Antes avisa a lo registrado con alDesvincular, para que, cuando las
 * pantallas se repinten ya sin estancia, no quede nada del huésped en el
 * móvil. Si uno falla, el resto se avisa igual y el móvil se desvincula.
 */
export function desvincular(): void {
  alDesvincularOyentes.forEach((oyente) => {
    try {
      oyente();
    } catch (error) {
      console.error("Fallo al olvidar datos del huésped al desvincular", error);
    }
  });
  escribir(CLAVE_ESTANCIA, null);
  escribir(CLAVE_CODIGO, null);
}

/** Avisa cuando cambia el rol, el código o la estancia. Devuelve la función para dejar de escuchar. */
export function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}
