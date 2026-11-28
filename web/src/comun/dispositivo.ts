// Lo que se guarda en el dispositivo, en localStorage.
//
// Si el navegador no deja usarlo (modo privado, almacenamiento bloqueado), se
// recuerda solo mientras la página está abierta.

const enMemoria = new Map<string, string>();

export function leerDelDispositivo(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return enMemoria.get(clave) ?? null;
  }
}

/** Con `null`, lo borra. */
export function guardarEnDispositivo(
  clave: string,
  valor: string | null,
): void {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch {
    if (valor === null) enMemoria.delete(clave);
    else enMemoria.set(clave, valor);
  }
}
