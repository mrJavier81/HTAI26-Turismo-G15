import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Link, Navigate } from "react-router";

import { leerCodigoEstancia, suscribir } from "../api/sesion";
import { Pantalla } from "../comun/Pantalla";
import { LectorQR } from "../qr/LectorQR";
import { AjusteVoz } from "../voz/AjusteVoz";
import { decir, repetir } from "../voz/decir";
import { PreguntaVoz } from "../voz/PreguntaVoz";
import { usePreferenciaVoz } from "../voz/preferencia";
import { fraseSinRed, horaCorta, masRecientesPrimero } from "./inicio";
import { useInicioHuesped } from "./sondeo";
import "./inicio.css";

/** `/huesped`: el estado de la habitación, los avisos y escanear la puerta. */
export function InicioHuesped() {
  const codigo = useSyncExternalStore(suscribir, leerCodigoEstancia);
  if (!codigo) return <Navigate to="/huesped/vincular" replace />;
  return <Inicio key={codigo} codigo={codigo} />;
}

function Inicio({ codigo }: { codigo: string }) {
  const id = useId();
  const { vista, escanear, deshacer } = useInicioHuesped(codigo);
  const preferencia = usePreferenciaVoz();
  const tituloEstado = useRef<HTMLHeadingElement>(null);
  const tituloAvisos = useRef<HTMLHeadingElement>(null);
  const [deshaciendo, setDeshaciendo] = useState<string | null>(null);
  const [lectura, setLectura] = useState<string | null>(null);
  const { datos, conexion, fallo } = vista;

  function repetirUltimo() {
    if (repetir()) return;
    const ultimo = datos?.avisos.at(-1);
    decir(ultimo ? ultimo.texto : "Todavía no hay avisos.");
  }

  async function deshacerAviso(avisoId: string) {
    if (deshaciendo) return;
    setDeshaciendo(avisoId);
    try {
      // Si el botón desaparece, el foco no se pierde: pasa al título «Avisos».
      if (await deshacer(avisoId)) tituloAvisos.current?.focus();
    } finally {
      setDeshaciendo(null);
    }
  }

  return (
    <Pantalla titulo="Tu habitación">
      {preferencia === null && (
        // Al responder, la pregunta desaparece: el foco pasa al estado.
        <PreguntaVoz onRespondida={() => tituloEstado.current?.focus()} />
      )}

      <section aria-labelledby={`${id}-estado`}>
        <h2 id={`${id}-estado`} ref={tituloEstado} tabIndex={-1}>
          Estado
        </h2>
        {!datos && !fallo && conexion === "cargando" && (
          <p>Cargando el estado de tu habitación…</p>
        )}
        {fallo && (
          <>
            <p className="error-campo">{fallo}</p>
            <p>
              <Link className="enlace-suelto" to="/huesped/vincular">
                Volver a escribir el código
              </Link>
            </p>
          </>
        )}
        {/* Ya se ha dicho al perder la conexión: aquí solo se ve. */}
        {conexion === "sin_red" && (
          <p className="sin-red">
            <span aria-hidden="true">⚠ </span>
            {fraseSinRed(datos?.hora ?? null)}
          </p>
        )}
        {datos && (
          <>
            <p className="resumen">{datos.resumen}</p>
            <button type="button" onClick={() => decir(datos.resumen)}>
              Escuchar
            </button>
          </>
        )}
      </section>

      {/* La lectura no la anuncia el lector QR: la respuesta es lo que se dice.
          Aquí no hay otra forma de dar la puerta, así que si la cámara no se
          abre el lector no ofrece una entrada manual. */}
      <LectorQR
        anunciarLectura={false}
        entradaManual={false}
        onLeida={(etiqueta) => void escanear(etiqueta).then(setLectura)}
      />
      {lectura && (
        <p className="lectura">
          <strong>Al escanear:</strong> {lectura}
        </p>
      )}

      <div className="botonera">
        <button type="button" onClick={repetirUltimo}>
          Repetir el último aviso
        </button>
        <Link className="boton boton-secundario" to="/huesped/objetos">
          Tus objetos
        </Link>
        <Link className="boton boton-secundario" to="/huesped/recorrido">
          Recorrido guiado
        </Link>
        <Link className="boton boton-secundario" to="/huesped/perfil">
          Tu perfil
        </Link>
        <Link className="boton boton-secundario" to="/huesped/checkout">
          Finalizar mi estancia
        </Link>
        <Link className="boton boton-secundario" to="/huesped/privacidad">
          Privacidad
        </Link>
      </div>

      <section aria-labelledby={`${id}-avisos`}>
        <h2 id={`${id}-avisos`} ref={tituloAvisos} tabIndex={-1}>
          Avisos
        </h2>
        {datos && datos.avisos.length === 0 && <p>Todavía no hay avisos.</p>}
        {datos && datos.avisos.length > 0 && (
          <ol className="avisos">
            {masRecientesPrimero(datos.avisos).map((aviso) => (
              <li key={aviso.id}>
                <time dateTime={aviso.fecha}>{horaCorta(aviso.fecha)}</time>{" "}
                {aviso.texto}
                {aviso.se_puede_deshacer && (
                  // El nombre lleva el aviso entero: con varios, se sabe cuál.
                  <button
                    type="button"
                    className="boton-secundario deshacer"
                    aria-label={`Deshacer: ${aviso.texto}`}
                    aria-disabled={deshaciendo === aviso.id || undefined}
                    onClick={() => void deshacerAviso(aviso.id)}
                  >
                    Deshacer
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {preferencia !== null && <AjusteVoz />}
    </Pantalla>
  );
}
