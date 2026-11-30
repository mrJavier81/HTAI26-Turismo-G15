// El motor del inicio del huésped (SPEC-014): carga el estado y los avisos,
// pregunta por avisos nuevos cada 10 segundos y decide qué se dice.
//
// Qué se dice solo:
// - Al abrir, nada: se ve el estado y los avisos.
// - Con la app abierta, cada aviso que llega se dice una vez.
// - Al escanear su puerta, el resumen y los avisos que no había oído.
// - Si la API deja de responder, se dice una vez.

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import type { Aviso } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anunciar } from "../voz/anunciar";
import { decir } from "../voz/decir";
import {
  avisosSinOir,
  esDeSuHabitacion,
  fraseOtraPuerta,
  fraseSinRed,
  marcaTrasOir,
  ordenarAvisos,
  textoAlEscanear,
  unirAvisos,
} from "./inicio";
import {
  guardarMarca,
  guardarUltimoConocido,
  leerMarca,
  leerUltimoConocido,
} from "./memoria";

/** Cada cuánto se pregunta por avisos nuevos. */
export const SONDEO_MS = 10_000;

/** Al escanear, cuánto se espera a la API antes de decir lo que ya se sabe. */
export const ESPERA_ESCANEO_MS = 3_000;

export interface DatosInicio {
  estanciaId: string;
  habitacionId: string;
  resumen: string;
  /** Del más antiguo al más reciente. */
  avisos: Aviso[];
  /** Cuándo se supo, en ISO. */
  hora: string;
  /** Vienen del dispositivo, no de la API: es el último estado conocido. */
  guardados: boolean;
}

export interface VistaInicio {
  datos: DatosInicio | null;
  conexion: "cargando" | "bien" | "sin_red";
  /** Un fallo que no es de red, con la frase de la API: el código ya no vale… */
  fallo: string | null;
}

export const VISTA_INICIAL: VistaInicio = {
  datos: null,
  conexion: "cargando",
  fallo: null,
};

export interface MotorInicio {
  arrancar(): void;
  parar(): void;
  /** Lo que hace al leer una etiqueta. Devuelve lo que ha dicho. */
  escanear(etiqueta: EtiquetaQR): Promise<string>;
  /**
   * Deshace un aviso `perfil_actualizado` (SPEC-020) y dice lo deshecho, o
   * por qué no se ha podido. Devuelve si el aviso ya no se puede deshacer.
   */
  deshacer(avisoId: string): Promise<boolean>;
}

/** Si no hay red al deshacer: el aviso sigue ahí para volver a intentarlo. */
export const FRASE_DESHACER_SIN_RED =
  "No he podido deshacerlo porque no hay conexión. Vuelve a intentarlo en un momento.";

/** Sin respuesta, o un error del servidor: se sigue con el último estado conocido. */
function esSinRed(error: unknown): boolean {
  return (
    !(error instanceof FalloApi) || error.estado === 0 || error.estado >= 500
  );
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => window.setTimeout(resolver, ms));
}

export function crearMotor(
  codigo: string,
  publicar: (vista: VistaInicio) => void,
): MotorInicio {
  let vista: VistaInicio = VISTA_INICIAL;
  let parado = false;
  let temporizador: number | undefined;
  let enCurso: Promise<void> | null = null;
  let escaneando = false;
  /** Los avisos que ya estaban al abrir: no se dicen solos. */
  let alAbrir: Set<string> | null = null;
  /** Los avisos ya dichos en esta sesión: ninguno se dice dos veces solo. */
  const dichos = new Set<string>();

  function cambiar(cambios: Partial<VistaInicio>) {
    vista = { ...vista, ...cambios };
    if (!parado) publicar(vista);
  }

  function hablar(texto: string, urgente = false) {
    if (!parado) decir(texto, { urgente });
  }

  function fijarDatos(datos: DatosInicio) {
    alAbrir ??= new Set(datos.avisos.map((aviso) => aviso.id));
    cambiar({ datos });
    if (datos.guardados) return;
    guardarUltimoConocido({
      codigo,
      estancia_id: datos.estanciaId,
      habitacion_id: datos.habitacionId,
      resumen_voz: datos.resumen,
      avisos: datos.avisos,
      hora: datos.hora,
    });
  }

  async function traer(): Promise<void> {
    const conocidos = vista.datos;
    if (!conocidos || conocidos.guardados) {
      // La sesión solo guarda el código: la estancia y la habitación salen de
      // vincular otra vez, que no cambia nada en el servidor.
      const { estancia, habitacion } = await api.vincular(codigo);
      const [estado, avisos] = await Promise.all([
        api.estado(estancia.id),
        api.avisos(estancia.id),
      ]);
      fijarDatos({
        estanciaId: estancia.id,
        habitacionId: habitacion.id,
        resumen: estado.resumen_voz,
        avisos: ordenarAvisos(avisos),
        hora: new Date().toISOString(),
        guardados: false,
      });
      return;
    }
    const ultimo = conocidos.avisos.at(-1);
    const [estado, llegados] = await Promise.all([
      api.estado(conocidos.estanciaId),
      api.avisos(conocidos.estanciaId, ultimo?.fecha),
    ]);
    // Lo que haya cambiado mientras tanto (otra vuelta, un escaneo) se conserva.
    const actuales = vista.datos ?? conocidos;
    fijarDatos({
      ...actuales,
      resumen: estado.resumen_voz,
      avisos: unirAvisos(actuales.avisos, llegados),
      hora: new Date().toISOString(),
      guardados: false,
    });
  }

  /** Trae lo último. Si ya hay una petición en marcha, espera a esa. */
  function actualizar(): Promise<void> {
    enCurso ??= (async () => {
      try {
        await traer();
        if (vista.conexion === "sin_red" && !parado) {
          anunciar("Conexión recuperada.");
        }
        cambiar({ conexion: "bien" });
      } catch (error) {
        if (!esSinRed(error)) {
          const frase = (error as FalloApi).detail;
          cambiar({ fallo: frase });
          hablar(frase, true);
          return;
        }
        if (!vista.datos) {
          const guardado = leerUltimoConocido(codigo);
          if (guardado) {
            fijarDatos({
              estanciaId: guardado.estancia_id,
              habitacionId: guardado.habitacion_id,
              resumen: guardado.resumen_voz,
              avisos: ordenarAvisos(guardado.avisos),
              hora: guardado.hora,
              guardados: true,
            });
          }
        }
        if (vista.conexion !== "sin_red") {
          hablar(fraseSinRed(vista.datos?.hora ?? null), true);
        }
        cambiar({ conexion: "sin_red" });
      } finally {
        enCurso = null;
      }
    })();
    return enCurso;
  }

  function marcarOidos(estanciaId: string, avisos: Aviso[]) {
    if (avisos.length === 0) return;
    avisos.forEach((aviso) => dichos.add(aviso.id));
    guardarMarca(estanciaId, marcaTrasOir(leerMarca(estanciaId), avisos));
  }

  /** Dice, una sola vez, los avisos llegados con la app abierta que no había oído. */
  function decirLlegados() {
    const datos = vista.datos;
    if (!datos || !alAbrir || escaneando || parado) return;
    const abiertos = alAbrir;
    const porDecir = avisosSinOir(
      datos.avisos,
      leerMarca(datos.estanciaId),
    ).filter((aviso) => !dichos.has(aviso.id) && !abiertos.has(aviso.id));
    if (porDecir.length === 0) return;
    hablar(porDecir.map((aviso) => aviso.texto).join(" "));
    marcarOidos(datos.estanciaId, porDecir);
  }

  function oculta(): boolean {
    return document.visibilityState === "hidden";
  }

  async function vuelta() {
    window.clearTimeout(temporizador);
    if (parado) return;
    if (!oculta()) {
      await actualizar();
      decirLlegados();
    }
    if (!parado && !vista.fallo) {
      temporizador = window.setTimeout(() => void vuelta(), SONDEO_MS);
    }
  }

  function alCambiarVisibilidad() {
    // Al volver a la app se pregunta en el acto, sin esperar a la vuelta.
    if (!oculta() && !vista.fallo) void vuelta();
  }

  /** Sustituye los avisos que cambian y añade los nuevos, sin perder otros cambios. */
  function aplicarAvisos(avisos: Aviso[]) {
    const actuales = vista.datos;
    if (!actuales) return;
    fijarDatos({ ...actuales, avisos: unirAvisos(actuales.avisos, avisos) });
  }

  return {
    arrancar() {
      document.addEventListener("visibilitychange", alCambiarVisibilidad);
      void vuelta();
    },

    parar() {
      parado = true;
      window.clearTimeout(temporizador);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    },

    async escanear(etiqueta) {
      const datos = vista.datos;
      if (!datos) {
        const frase =
          vista.fallo ??
          (vista.conexion === "cargando"
            ? "Todavía se está cargando tu habitación. Vuelve a escanear en un momento."
            : fraseSinRed(null));
        hablar(frase, true);
        return frase;
      }
      if (!esDeSuHabitacion(etiqueta, datos.habitacionId)) {
        const frase = fraseOtraPuerta(etiqueta.habitacion, datos.habitacionId);
        hablar(frase);
        return frase;
      }
      // Pregunta antes de hablar, pero sin hacer esperar a quien está en la puerta.
      escaneando = true;
      try {
        await Promise.race([actualizar(), esperar(ESPERA_ESCANEO_MS)]);
      } finally {
        escaneando = false;
      }
      const actuales = vista.datos ?? datos;
      const sinOir = avisosSinOir(
        actuales.avisos,
        leerMarca(actuales.estanciaId),
      ).filter((aviso) => !dichos.has(aviso.id));
      const frase = textoAlEscanear(actuales.resumen, sinOir);
      hablar(frase);
      marcarOidos(actuales.estanciaId, sinOir);
      return frase;
    },

    async deshacer(avisoId) {
      const datos = vista.datos;
      if (!datos) return false;
      try {
        const actualizados = await api.deshacerAviso(avisoId);
        aplicarAvisos(actualizados);
        // El aviso nuevo («Deshecho…») se dice aquí: el sondeo ya no lo repite.
        const nuevos = actualizados.filter((aviso) => aviso.id !== avisoId);
        hablar(nuevos.map((aviso) => aviso.texto).join(" "));
        marcarOidos(datos.estanciaId, nuevos);
        return true;
      } catch (error) {
        if (esSinRed(error)) {
          hablar(FRASE_DESHACER_SIN_RED, true);
          return false;
        }
        hablar((error as FalloApi).detail, true);
        if ((error as FalloApi).estado !== 409) return false;
        // Ya no se puede deshacer (otro cambio lo ha dejado atrás): sin botón.
        const aviso = datos.avisos.find((a) => a.id === avisoId);
        if (aviso) aplicarAvisos([{ ...aviso, se_puede_deshacer: false }]);
        return true;
      }
    },
  };
}

/** El motor dentro de una pantalla: arranca al montarla y se para al salir. */
export function useInicioHuesped(codigo: string) {
  const [vista, setVista] = useState<VistaInicio>(VISTA_INICIAL);
  const motor = useRef<MotorInicio | null>(null);

  useEffect(() => {
    const nuevo = crearMotor(codigo, setVista);
    motor.current = nuevo;
    nuevo.arrancar();
    return () => nuevo.parar();
  }, [codigo]);

  const escanear = useCallback(
    (etiqueta: EtiquetaQR) =>
      motor.current?.escanear(etiqueta) ?? Promise.resolve(""),
    [],
  );

  const deshacer = useCallback(
    (avisoId: string) =>
      motor.current?.deshacer(avisoId) ?? Promise.resolve(false),
    [],
  );

  return { vista, escanear, deshacer };
}
