// El detector de objetos en el navegador (SPEC-007).
//
// YOLO26n, preentrenado en COCO y exportado a ONNX, corre en el propio móvil
// con onnxruntime-web (WebAssembly, un hilo). La foto no sale del dispositivo:
// las únicas peticiones de red son el modelo y el .wasm, y solo la primera vez.
//
//   await cargarDetector();          // opcional: detectar() lo carga si hace falta
//   const detecciones = await detectar(archivo);

import type { InferenceSession, Tensor } from "onnxruntime-web";
import urlWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

import type { Deteccion } from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import { rgbaAEntrada } from "./entrada";
import { calcularRelleno, type Relleno } from "./geometria";
import {
  procesarSalida,
  UMBRAL_POR_DEFECTO,
  type DeteccionConCaja,
} from "./postproceso";

/** Dónde está el modelo, servido por la propia web. */
export const URL_MODELO = `${import.meta.env.BASE_URL}modelos/yolo26n.onnx`;

/** Lado de la entrada cuadrada del modelo. */
const LADO = 640;

/** Lo que se espera tras anunciar «Analizando la foto», antes de calcular. */
const PAUSA_ANUNCIO_MS = 150;

/** Gris de relleno, el mismo que usa Ultralytics al entrenar. */
const GRIS_RELLENO = "rgb(114, 114, 114)";

/** Lo que se puede analizar: un archivo de foto o una imagen ya cargada. */
export type FuenteImagen =
  Blob | HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export interface OpcionesDeteccion {
  /** Confianza mínima, de 0 a 1. Por defecto, 0,35. */
  umbral?: number;
}

/**
 * El error que lanzan `cargarDetector` y `detectar`. El mensaje está listo para
 * enseñarlo y ya se ha anunciado por la región aria-live.
 */
export class ErrorDetector extends Error {
  readonly motivo: "carga" | "analisis";

  constructor(motivo: "carga" | "analisis", mensaje: string, causa?: unknown) {
    super(mensaje, { cause: causa });
    this.name = "ErrorDetector";
    this.motivo = motivo;
  }
}

interface Modelo {
  sesion: InferenceSession;
  Tensor: typeof Tensor;
}

let modelo: Promise<Modelo> | null = null;
/** Los análisis van de uno en uno: la sesión no admite dos a la vez. */
let cola: Promise<unknown> = Promise.resolve();

async function crearModelo(): Promise<Modelo> {
  // Se importa aquí para que onnxruntime-web no se descargue al abrir la app.
  const ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.numThreads = 1; // los hilos piden cabeceras COOP y COEP
  ort.env.wasm.wasmPaths = { wasm: urlWasm };
  const sesion = await ort.InferenceSession.create(URL_MODELO, {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all",
  });
  return { sesion, Tensor: ort.Tensor };
}

function obtenerModelo(): Promise<Modelo> {
  if (!modelo) {
    anunciar("Cargando el detector");
    modelo = crearModelo().catch((causa: unknown) => {
      modelo = null;
      const error = new ErrorDetector(
        "carga",
        "No se ha podido cargar el detector. Comprueba la conexión y vuelve a intentarlo.",
        causa,
      );
      anunciar(error.message);
      throw error;
    });
  }
  return modelo;
}

/**
 * Carga el modelo. Solo la primera vez: después devuelve la misma carga. Si
 * falla, lo anuncia y lanza un `ErrorDetector`; la siguiente llamada lo
 * vuelve a intentar.
 */
export async function cargarDetector(): Promise<void> {
  await obtenerModelo();
}

/**
 * Pinta la imagen en el cuadrado de entrada. Un archivo se abre con <img>,
 * que respeta la orientación EXIF: una foto en vertical se ve en vertical.
 */
async function abrirImagen(fuente: FuenteImagen): Promise<{
  imagen: CanvasImageSource;
  ancho: number;
  alto: number;
  cerrar: () => void;
}> {
  if (!(fuente instanceof Blob)) {
    const ancho =
      fuente instanceof HTMLImageElement ? fuente.naturalWidth : fuente.width;
    const alto =
      fuente instanceof HTMLImageElement ? fuente.naturalHeight : fuente.height;
    return { imagen: fuente, ancho, alto, cerrar: () => {} };
  }
  const url = URL.createObjectURL(fuente);
  const imagen = new Image();
  imagen.decoding = "async";
  imagen.src = url;
  try {
    await imagen.decode();
  } catch (causa) {
    URL.revokeObjectURL(url);
    throw causa;
  }
  return {
    imagen,
    ancho: imagen.naturalWidth,
    alto: imagen.naturalHeight,
    cerrar: () => URL.revokeObjectURL(url),
  };
}

function prepararEntrada(
  imagen: CanvasImageSource,
  relleno: Relleno,
): Float32Array {
  const lienzo = document.createElement("canvas");
  lienzo.width = LADO;
  lienzo.height = LADO;
  const contexto = lienzo.getContext("2d", { willReadFrequently: true });
  if (!contexto) throw new Error("El navegador no deja usar un canvas 2D.");
  contexto.fillStyle = GRIS_RELLENO;
  contexto.fillRect(0, 0, LADO, LADO);
  contexto.imageSmoothingEnabled = true;
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(
    imagen,
    relleno.x,
    relleno.y,
    relleno.anchoEscalado,
    relleno.altoEscalado,
  );
  return rgbaAEntrada(contexto.getImageData(0, 0, LADO, LADO).data, LADO);
}

async function analizar(
  fuente: FuenteImagen,
  umbral: number,
): Promise<DeteccionConCaja[]> {
  const { sesion, Tensor } = await obtenerModelo();
  anunciar("Analizando la foto");
  // El cálculo bloquea la página. Antes se deja que el anuncio llegue a la
  // región aria-live (tarda 100 ms) y que la pantalla pinte su estado.
  await new Promise((listo) => setTimeout(listo, PAUSA_ANUNCIO_MS));

  let abierta: Awaited<ReturnType<typeof abrirImagen>> | null = null;
  try {
    abierta = await abrirImagen(fuente);
    const relleno = calcularRelleno(abierta.ancho, abierta.alto, LADO);
    const datos = prepararEntrada(abierta.imagen, relleno);
    const resultado = await sesion.run({
      [sesion.inputNames[0]]: new Tensor("float32", datos, [1, 3, LADO, LADO]),
    });
    const salida = resultado[sesion.outputNames[0]];
    return procesarSalida(
      salida.data as Float32Array,
      salida.dims,
      relleno,
      umbral,
    );
  } catch (causa) {
    const error = new ErrorDetector(
      "analisis",
      "No se ha podido analizar la foto. Prueba con otra foto o hazla de nuevo.",
      causa,
    );
    anunciar(error.message);
    throw error;
  } finally {
    abierta?.cerrar();
  }
}

/**
 * Como `detectar`, pero cada detección lleva también su caja (de 0 a 1), para
 * pintarla. La usa el banco de pruebas.
 */
export function detectarConCajas(
  fuente: FuenteImagen,
  { umbral = UMBRAL_POR_DEFECTO }: OpcionesDeteccion = {},
): Promise<DeteccionConCaja[]> {
  const turno = cola.then(() => analizar(fuente, umbral));
  cola = turno.catch(() => {});
  return turno;
}

/**
 * Analiza una foto en el propio dispositivo y devuelve lo que hay y dónde,
 * según el contrato: solo nuestras clases, una vez cada objeto y de más a
 * menos confianza. Carga el modelo si hace falta.
 */
export async function detectar(
  fuente: FuenteImagen,
  opciones: OpcionesDeteccion = {},
): Promise<Deteccion[]> {
  const detecciones = await detectarConCajas(fuente, opciones);
  return detecciones.map(({ clase, confianza, posicion, cx, cy }) => ({
    clase,
    confianza,
    posicion,
    cx,
    cy,
  }));
}
