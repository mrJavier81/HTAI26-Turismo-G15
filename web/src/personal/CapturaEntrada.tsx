// `/personal/intervencion/:id/entrada`: la captura de entrada (SPEC-010).
//
// Rosa recorre las zonas: escanea la etiqueta, hace la foto y acepta. Cuando
// todas están capturadas, fija la referencia y puede empezar a limpiar.
//
// La ruta solo trae el id de la intervención. La habitación llega de la ficha
// (SPEC-009) en `location.state` (`EstadoIntervencion`), y se recuerda en el dispositivo para que una
// recarga no la pierda. Qué zonas están capturadas lo dice el servidor, en
// `ficha.intervencion_abierta`; lo visto en cada una, el almacén local.

import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import type { Habitacion, Intervencion, Zona } from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import {
  capitalizar,
  cuerpoCaptura,
  enumerar,
  fraseFaltan,
  NOMBRE_OBJETO,
  soloObjetos,
  zonasQueFaltan,
  type DeteccionObjeto,
} from "./captura";
import { INTERVENCION_CERRADA } from "./confirmaciones";
import "./personal.css";
import {
  borrarCapturas,
  guardarCaptura,
  leerCapturas,
  leerHabitacionDe,
  recordarHabitacion,
  type CapturaLocal,
} from "./miniaturas";
import type { EstadoIntervencion } from "./ficha";
import { PasoZona } from "./PasoZona";

type Carga =
  | { clave: string; fallo: string; conFicha: boolean }
  | {
      clave: string;
      habitacion: Habitacion;
      intervencion: Intervencion;
      capturas: Record<string, CapturaLocal>;
    };

function detalle(error: unknown): string {
  return error instanceof FalloApi
    ? error.detail
    : "No se ha podido cargar la intervención.";
}

/**
 * Si la intervención ya se cerró. La ficha solo dice cuál está abierta: que
 * esta se cerró lo dice su checklist. Solo se pregunta cuando la ficha no la
 * tiene abierta; si la intervención no existe, tampoco está cerrada.
 */
function estaCerrada(intervencionId: string): Promise<boolean> {
  return api.checklist(intervencionId).then(
    (checklist) => checklist.intervencion.fase === "cerrada",
    () => false,
  );
}

export function CapturaEntrada() {
  const { id = "" } = useParams();
  const { state } = useLocation();
  // Sin estado (la URL abierta a mano o en otra pestaña), lo recordado en el
  // dispositivo; si tampoco, se manda a escanear la puerta.
  const habitacionId =
    (state as EstadoIntervencion | null)?.habitacion?.id ??
    leerHabitacionDe(id);
  const [intento, setIntento] = useState(0);
  const [carga, setCarga] = useState<Carga | null>(null);

  useEffect(() => {
    if (habitacionId) recordarHabitacion(id, habitacionId);
  }, [id, habitacionId]);

  const clave = `${id}#${habitacionId}#${intento}`;

  useEffect(() => {
    if (!habitacionId) return;
    let vigente = true;
    Promise.all([
      api.habitacion(habitacionId),
      api.ficha(habitacionId),
      leerCapturas(id, "entrada"),
    ]).then(
      async ([habitacion, ficha, locales]) => {
        if (!vigente) return;
        const intervencion = ficha.intervencion_abierta;
        if (!intervencion || intervencion.id !== id) {
          // Cerrada (SPEC-012): se dice y no se deja cambiar nada. Si este
          // móvil aún guarda algo suyo, se borra.
          const cerrada = await estaCerrada(id);
          if (!vigente) return;
          if (cerrada) void borrarCapturas(id);
          setCarga({
            clave,
            conFicha: true,
            fallo: cerrada
              ? INTERVENCION_CERRADA
              : `La intervención ${id} no está abierta en la habitación ${habitacionId}. Vuelve a la ficha y pulsa «Empezar» o «Continuar».`,
          });
          return;
        }
        const capturas: Record<string, CapturaLocal> = {};
        for (const c of locales) capturas[c.zona_id] = c;
        setCarga({ clave, habitacion, intervencion, capturas });
      },
      (error: unknown) => {
        if (vigente)
          setCarga({ clave, conFicha: false, fallo: detalle(error) });
      },
    );
    return () => {
      vigente = false;
    };
  }, [clave, id, habitacionId]);

  const actual = carga?.clave === clave ? carga : null;

  return (
    <Pantalla titulo="Captura de entrada">
      {!habitacionId && (
        <>
          <p>
            No sé de qué habitación es esta intervención. Escanea la puerta y
            pulsa «Continuar» en la ficha.
          </p>
          <div className="acciones">
            <Link className="boton" to="/personal">
              Escanear la puerta
            </Link>
          </div>
        </>
      )}

      {habitacionId && !actual && <p>Cargando la intervención…</p>}

      {actual && "fallo" in actual && (
        <>
          <p role="alert" className="mensaje error-campo">
            <span aria-hidden="true">⚠️ </span>
            {actual.fallo}
          </p>
          <div className="acciones">
            {!actual.conFicha && (
              <button
                type="button"
                onClick={() => {
                  document.querySelector<HTMLElement>("main h1")?.focus();
                  setIntento((n) => n + 1);
                }}
              >
                Reintentar
              </button>
            )}
            <Link
              className="boton boton-secundario"
              to={`/personal/habitacion/${habitacionId}`}
            >
              Volver a la ficha
            </Link>
          </div>
        </>
      )}

      {actual && "habitacion" in actual && (
        <Captura
          key={actual.clave}
          intervencionId={id}
          habitacion={actual.habitacion}
          intervencionInicial={actual.intervencion}
          capturasIniciales={actual.capturas}
        />
      )}
    </Pantalla>
  );
}

interface PropsCaptura {
  intervencionId: string;
  habitacion: Habitacion;
  intervencionInicial: Intervencion;
  capturasIniciales: Record<string, CapturaLocal>;
}

function Captura({
  intervencionId,
  habitacion,
  intervencionInicial,
  capturasIniciales,
}: PropsCaptura) {
  const [intervencion, setIntervencion] = useState(intervencionInicial);
  const [capturas, setCapturas] = useState(capturasIniciales);
  const [repetir, setRepetir] = useState(false);
  const [fijando, setFijando] = useState(false);
  const [errorFijar, setErrorFijar] = useState<string | null>(null);
  const idFaltan = useId();
  const tituloFijar = useRef<HTMLHeadingElement>(null);
  const tituloLimpiar = useRef<HTMLHeadingElement>(null);

  const zonas = habitacion.zonas.filter((z) =>
    intervencion.zonas.includes(z.id),
  );
  const faltan = zonasQueFaltan(
    habitacion,
    intervencion.zonas,
    intervencion.zonas_capturadas,
  );
  const completo = faltan.length === 0;
  const fijada = intervencion.fase !== "entrada";
  const conPaso = !fijada && (!completo || repetir);

  // Al terminar la última zona, o al terminar de repetir una, el paso de zona
  // desaparece y el foco pasa a «Fijar referencia». Al cargar la pantalla,
  // no: allí manda el <h1>.
  const antes = useRef({ completo, fijada, repetir });
  useEffect(() => {
    const previo = antes.current;
    antes.current = { completo, fijada, repetir };
    if (fijada && !previo.fijada) {
      tituloLimpiar.current?.focus();
    } else if (completo && (!previo.completo || (previo.repetir && !repetir))) {
      tituloFijar.current?.focus();
    }
  }, [completo, fijada, repetir]);

  async function aceptarZona(
    zona: Zona,
    detecciones: DeteccionObjeto[],
    miniatura: Blob | null,
  ) {
    const actualizada = await api.capturarEntrada(
      intervencionId,
      zona.id,
      cuerpoCaptura(detecciones),
    );
    const registro: CapturaLocal = {
      intervencion_id: intervencionId,
      fase: "entrada",
      zona_id: zona.id,
      miniatura,
      detecciones,
      guardada_en: new Date().toISOString(),
    };
    void guardarCaptura(registro);
    setCapturas((c) => ({ ...c, [zona.id]: registro }));
    setIntervencion(actualizada);
    setRepetir(false);
    const pendientes = zonasQueFaltan(
      habitacion,
      actualizada.zonas,
      actualizada.zonas_capturadas,
    );
    anunciar(
      `${capitalizar(zona.nombre)} capturada. ${
        pendientes.length
          ? fraseFaltan(pendientes)
          : "Todas las zonas están capturadas. Ya puedes fijar la referencia."
      }`,
    );
  }

  async function fijar() {
    setFijando(true);
    setErrorFijar(null);
    try {
      const checklist = await api.fijarEntrada(intervencionId);
      setIntervencion(checklist.intervencion);
      anunciar("Referencia fijada. Ya puedes limpiar.");
    } catch (error) {
      const texto =
        error instanceof FalloApi
          ? error.detail
          : "No se ha podido fijar la referencia. Vuelve a intentarlo.";
      setErrorFijar(texto);
      anunciar(texto);
    }
    setFijando(false);
  }

  if (fijada) {
    return (
      <section>
        <h2 ref={tituloLimpiar} tabIndex={-1}>
          <span aria-hidden="true">✅ </span>Ya puedes limpiar
        </h2>
        <p>
          La referencia de la habitación {habitacion.id} está guardada: así
          tiene que quedar todo al terminar.
        </p>
        <div className="acciones">
          <Link
            className="boton"
            to={`/personal/intervencion/${intervencionId}/salida`}
            state={{ habitacion } satisfies EstadoIntervencion}
          >
            Empezar la captura de salida
          </Link>
        </div>
      </section>
    );
  }

  const capturadas = intervencion.zonas_capturadas;

  return (
    <>
      <p>
        Habitación {habitacion.id} · {capturadas.length} de {zonas.length} zonas
        capturadas.
      </p>

      {conPaso && (
        <PasoZona
          habitacion={habitacion}
          zonas={intervencion.zonas}
          capturadas={capturadas}
          onAceptar={aceptarZona}
          // «Repetir una zona» desaparece al pulsarlo: el foco entra aquí.
          focoAlEntrar={repetir}
        />
      )}

      <section>
        <h2>Zonas</h2>
        <ul className="lista-zonas">
          {zonas.map((zona) => {
            const hecha = capturadas.includes(zona.id);
            const local = capturas[zona.id];
            const visto = local
              ? soloObjetos(local.detecciones).map(
                  (d) => NOMBRE_OBJETO[d.clase],
                )
              : null;
            return (
              <li key={zona.id}>
                <strong>{capitalizar(zona.nombre)}</strong>
                {" · "}
                {hecha ? (
                  <span className="estado-capturada">
                    <span aria-hidden="true">✅ </span>Capturada
                  </span>
                ) : (
                  <span className="estado-pendiente">
                    <span aria-hidden="true">⏳ </span>Pendiente
                  </span>
                )}
                {hecha && (
                  <p>
                    {visto === null
                      ? "Capturada desde otro móvil o antes de recargar."
                      : visto.length
                        ? capitalizar(enumerar(visto))
                        : "Sin objetos"}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 ref={tituloFijar} tabIndex={-1}>
          Fijar referencia
        </h2>
        <p id={idFaltan}>
          {completo
            ? "Todas las zonas están capturadas. Al fijar, lo visto pasa a ser cómo tiene que quedar la habitación."
            : fraseFaltan(faltan)}
        </p>
        <div className="acciones">
          <button
            type="button"
            disabled={!completo || fijando}
            aria-describedby={idFaltan}
            onClick={() => void fijar()}
          >
            <span aria-hidden="true">📌</span>{" "}
            {fijando ? "Fijando…" : "Fijar referencia"}
          </button>
          {completo && !repetir && (
            <button
              type="button"
              className="boton-secundario"
              onClick={() => setRepetir(true)}
            >
              Repetir una zona
            </button>
          )}
        </div>
        {errorFijar && (
          <p className="mensaje error-campo">
            <span aria-hidden="true">⚠️ </span>
            {errorFijar}
          </p>
        )}
      </section>
    </>
  );
}
