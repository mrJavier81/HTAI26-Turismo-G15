// Detector de objetos en el navegador (SPEC-007). Lo usan SPEC-010, SPEC-011 y SPEC-021.

export {
  cargarDetector,
  detectar,
  detectarConCajas,
  ErrorDetector,
  URL_MODELO,
  type FuenteImagen,
  type OpcionesDeteccion,
} from "./detector";
export type { ClaseDetectable } from "./clases";
export { UMBRAL_POR_DEFECTO, type DeteccionConCaja } from "./postproceso";
export { aTercio } from "./tercios";
