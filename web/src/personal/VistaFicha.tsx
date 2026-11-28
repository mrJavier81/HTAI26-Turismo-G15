import { useId } from "react";
import { Link } from "react-router";

import type { Ficha, Habitacion } from "../contrato/tipos";
import { ICONO_IMPRESCINDIBLE, ICONO_NO_TOCAR } from "./clases";
import {
  agruparPorZona,
  conMayuscula,
  contar,
  imprescindiblesSinLocalizar,
  rutaIntervencion,
  type EstadoIntervencion,
} from "./ficha";
import { ObjetoConNivel } from "./ObjetoConNivel";
import "./personal.css";

interface Props {
  habitacion: Habitacion;
  ficha: Ficha;
  /** Mientras se crea la intervención, el botón no se puede volver a pulsar. */
  empezando: boolean;
  /** Qué ha fallado al pulsar «Empezar» y qué hacer. */
  falloEmpezar: string | null;
  onEmpezar: (estanciaId: string) => void;
}

/**
 * La ficha de la habitación para el personal (SPEC-009). Sin datos del
 * huésped: ni nombre, ni código de estancia, ni motivo.
 */
export function VistaFicha({
  habitacion,
  ficha,
  empezando,
  falloEmpezar,
  onEmpezar,
}: Props) {
  const id = useId();
  const estanciaId = ficha.estancia_id;

  if (estanciaId === null) {
    return <p>Esta habitación no tiene Mi Sitio.</p>;
  }

  const { insignias } = ficha;
  const grupos = agruparPorZona(ficha, habitacion.zonas);
  const sinLocalizar = imprescindiblesSinLocalizar(ficha);
  const abierta = ficha.intervencion_abierta;
  const continuar = abierta ? rutaIntervencion(abierta) : null;
  const estadoRuta: EstadoIntervencion = { habitacion };

  return (
    <>
      <ul className="ficha-insignias" aria-label="Resumen">
        <li>
          <span aria-hidden="true">{ICONO_IMPRESCINDIBLE}</span>
          {contar(
            insignias.imprescindibles,
            "imprescindible",
            "imprescindibles",
          )}
        </li>
        <li>
          <span aria-hidden="true">🚶</span>
          {contar(insignias.pasos_despejados, "zona de paso", "zonas de paso")}
        </li>
        {insignias.avisar_antes && (
          <li>
            <span aria-hidden="true">🔔</span>
            Avisar antes de entrar
          </li>
        )}
      </ul>

      <section aria-labelledby={`${id}-objetos`}>
        <h2 id={`${id}-objetos`}>Objetos por zona</h2>
        {sinLocalizar > 0 && (
          <p>
            Sin localizar todavía:{" "}
            {contar(sinLocalizar, "imprescindible", "imprescindibles")}.{" "}
            {abierta?.fase === "salida"
              ? `No ${sinLocalizar === 1 ? "se vio" : "se vieron"} en la captura de entrada.`
              : `La captura de entrada dirá dónde ${sinLocalizar === 1 ? "está" : "están"}.`}
          </p>
        )}
        {grupos.length === 0 && <p>No hay objetos que vigilar.</p>}
        {grupos.map((grupo) => (
          <section key={grupo.zona?.id ?? "sin-sitio"} className="ficha-zona">
            <h3>
              {grupo.zona ? conMayuscula(grupo.zona.nombre) : "Sin sitio fijo"}
              {grupo.noTocar && (
                <>
                  <span className="solo-lector">, </span>
                  <span className="marca-no-tocar">
                    <span aria-hidden="true">{ICONO_NO_TOCAR}</span>
                    No tocar
                  </span>
                </>
              )}
            </h3>
            {grupo.noTocar && <p>No muevas nada de esta zona.</p>}
            {grupo.objetos.length > 0 && (
              <ul className="ficha-objetos">
                {grupo.objetos.map((objeto) => (
                  <li key={objeto.id}>
                    <ObjetoConNivel clase={objeto.clase} nivel={objeto.nivel} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </section>

      <section aria-labelledby={`${id}-pasos`}>
        <h2 id={`${id}-pasos`}>Zonas de paso</h2>
        {ficha.pasos.length > 0 ? (
          <>
            <p>Tienen que quedar libres:</p>
            <ul>
              {ficha.pasos.map((paso) => (
                <li key={paso.id}>{conMayuscula(paso.nombre)}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>Esta habitación no tiene zonas de paso marcadas.</p>
        )}
      </section>

      <div className="ficha-accion">
        {abierta && continuar ? (
          <>
            <p>
              Hay una intervención abierta, en la captura de{" "}
              {abierta.fase === "salida" ? "salida" : "entrada"}.
            </p>
            <Link className="boton" to={continuar} state={estadoRuta}>
              Continuar
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-disabled={empezando}
              aria-describedby={falloEmpezar ? `${id}-fallo` : undefined}
              onClick={() => {
                if (!empezando) onEmpezar(estanciaId);
              }}
            >
              {empezando ? "Empezando…" : "Empezar"}
            </button>
            {falloEmpezar && (
              <p id={`${id}-fallo`} role="alert" className="error-campo">
                {falloEmpezar}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
