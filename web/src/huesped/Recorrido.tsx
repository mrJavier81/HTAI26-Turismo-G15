import { useCallback, useEffect, useId, useState } from "react";
import { Link, Navigate } from "react-router";

import { api } from "../api/cliente";
import { Pantalla } from "../comun/Pantalla";
import {
  RUTA_INICIO_HUESPED,
  RUTA_VINCULAR,
  useEstanciaVinculada,
} from "../comun/estanciaVinculada";
import type { Habitacion } from "../contrato/tipos";
import { LectorQR } from "../qr/LectorQR";
import { decir } from "../voz/decir";
import {
  anterior,
  DESCRIPCION,
  esFinal,
  FRASE_PRINCIPIO,
  pasosOrdenados,
  punto,
  respuestaEtiqueta,
  siguiente,
  type Posicion,
} from "./recorridoGuiado";
import "./inicio.css";
import "./recorrido.css";

const FRASE_SIN_CARGAR =
  "No se ha podido cargar el recorrido. Comprueba la conexión y pulsa «Volver a intentarlo».";

/** `/huesped/recorrido`: el recorrido guiado por la habitación (SPEC-018). */
export function Recorrido() {
  const estancia = useEstanciaVinculada();
  if (!estancia) return <Navigate to={RUTA_VINCULAR} replace />;
  return (
    <Pantalla titulo="Recorrido guiado">
      <RecorridoDe
        key={estancia.habitacion_id}
        habitacionId={estancia.habitacion_id}
      />
    </Pantalla>
  );
}

type Carga =
  | { estado: "cargando" }
  | { estado: "fallo" }
  | { estado: "lista"; habitacion: Habitacion };

function RecorridoDe({ habitacionId }: { habitacionId: string }) {
  const [carga, setCarga] = useState<Carga>({ estado: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    api.habitacion(habitacionId).then(
      (habitacion) => {
        if (!vigente) return;
        setCarga({ estado: "lista", habitacion });
        // Al abrir, la descripción de la habitación (criterio 1).
        decir(habitacion.descripcion_audio);
      },
      () => {
        if (!vigente) return;
        setCarga({ estado: "fallo" });
        decir(FRASE_SIN_CARGAR, { urgente: true });
      },
    );
    return () => {
      vigente = false;
    };
  }, [habitacionId, intento]);

  if (carga.estado === "cargando") return <p>Cargando el recorrido…</p>;
  if (carga.estado === "fallo") {
    return (
      <>
        <p className="error-campo">{FRASE_SIN_CARGAR}</p>
        <div className="botonera">
          <button
            type="button"
            onClick={() => {
              setCarga({ estado: "cargando" });
              setIntento((n) => n + 1);
            }}
          >
            Volver a intentarlo
          </button>
          <Link className="boton boton-secundario" to={RUTA_INICIO_HUESPED}>
            Volver al inicio
          </Link>
        </div>
      </>
    );
  }
  return <Pasos habitacion={carga.habitacion} />;
}

function Pasos({ habitacion }: { habitacion: Habitacion }) {
  const id = useId();
  const [pasos] = useState(() => pasosOrdenados(habitacion));
  const [posicion, setPosicion] = useState<Posicion>(DESCRIPCION);
  const [lectura, setLectura] = useState<string | null>(null);
  const actual = punto(habitacion, pasos, posicion);
  const final = esFinal(posicion, pasos.length);

  /** Va a `nueva` y la dice. Se llama dentro del toque: en iPhone, así suena la voz. */
  const ir = useCallback(
    (nueva: Posicion) => {
      const destino = punto(habitacion, pasos, nueva);
      setPosicion(nueva);
      setLectura(null);
      decir(destino.dicho, { urgente: destino.urgente });
    },
    [habitacion, pasos],
  );

  function atras() {
    if (posicion === DESCRIPCION) decir(FRASE_PRINCIPIO);
    else ir(anterior(posicion));
  }

  return (
    <>
      <section aria-labelledby={`${id}-punto`} className="punto-recorrido">
        <h2 id={`${id}-punto`}>{actual.titulo}</h2>
        {actual.urgente && (
          // Nunca solo color: icono y palabra (criterio 4).
          <p className="atencion">
            <span aria-hidden="true">⚠ </span>Atención
          </p>
        )}
        <p className="texto-paso">{actual.texto}</p>
      </section>

      {actual.zona && (
        <>
          {/* Cada paso con zona tiene su lector: al cambiar de paso, la cámara
              se apaga y el lector empieza de cero. La respuesta es lo que se
              dice, así que el lector no anuncia la lectura. */}
          <LectorQR
            key={posicion}
            anunciarLectura={false}
            entradaManual={false}
            onLeida={(etiqueta) => {
              const { frase } = respuestaEtiqueta(
                etiqueta,
                habitacion,
                actual.zona!,
              );
              setLectura(frase);
              decir(frase);
            }}
          />
          {lectura && (
            <p className="lectura">
              <strong>Al escanear:</strong> {lectura}
            </p>
          )}
        </>
      )}

      {/* Los tres botones están siempre: el foco se queda en el que se ha
          pulsado al cambiar de paso (criterio 2). Ninguno se desactiva, porque
          un botón desactivado con el foco encima lo pierde. */}
      <div className="botonera">
        <button type="button" onClick={atras}>
          Atrás
        </button>
        <button
          type="button"
          onClick={() => decir(actual.dicho, { urgente: actual.urgente })}
        >
          Repetir
        </button>
        <button
          type="button"
          onClick={() =>
            ir(final ? DESCRIPCION : siguiente(posicion, pasos.length))
          }
        >
          {final ? "Empezar de nuevo" : "Siguiente"}
        </button>
      </div>
      <p>
        <Link className="enlace-suelto" to={RUTA_INICIO_HUESPED}>
          Volver al inicio
        </Link>
      </p>
    </>
  );
}
