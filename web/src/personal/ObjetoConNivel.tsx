import type { ClaseObjeto, Nivel } from "../contrato/tipos";
import {
  ICONO_CLASE,
  ICONO_IMPRESCINDIBLE,
  ICONO_RESERVADO,
  NOMBRE_CLASE,
  NOMBRE_RESERVADO,
} from "./clases";
import "./personal.css";

interface Props {
  /** Sin clase, es un objeto personal que mantenimiento no puede ver (contrato, §7). */
  clase?: ClaseObjeto | null;
  nivel?: Nivel | null;
}

/**
 * Un objeto con su icono, su nombre y su nivel. Lo usan la ficha (SPEC-009),
 * las capturas (SPEC-010 y SPEC-011) y el cierre (SPEC-012).
 *
 * «Imprescindible» no depende del color: lleva icono y palabra (WCAG 1.4.1).
 * El icono de la clase se oculta al lector, porque el nombre va escrito al lado.
 */
export function ObjetoConNivel({ clase, nivel }: Props) {
  if (!clase) {
    return (
      <span className="objeto">
        <span className="objeto-icono" aria-hidden="true">
          {ICONO_RESERVADO}
        </span>
        <span className="objeto-nombre">{NOMBRE_RESERVADO}</span>
      </span>
    );
  }

  return (
    <span className="objeto">
      <span className="objeto-icono" aria-hidden="true">
        {ICONO_CLASE[clase]}
      </span>
      <span className="objeto-nombre">{NOMBRE_CLASE[clase]}</span>
      {nivel && <span className="solo-lector">, </span>}
      {nivel === "imprescindible" && (
        <span className="nivel nivel-imprescindible">
          <span aria-hidden="true">{ICONO_IMPRESCINDIBLE}</span>
          Imprescindible
        </span>
      )}
      {nivel === "importante" && <span className="nivel">Importante</span>}
      {nivel === "secundario" && <span className="nivel">Secundario</span>}
    </span>
  );
}
