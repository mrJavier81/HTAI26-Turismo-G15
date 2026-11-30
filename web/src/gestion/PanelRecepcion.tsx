import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { semilla } from "../api/semilla";
import { Pantalla } from "../comun/Pantalla";
import { useRol } from "../comun/roles";
import type {
  RespuestaCrearEstancia,
  ResumenEstancia,
} from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import {
  textoAvisos,
  textoEstado,
  textoFechas,
  textoObjetos,
  textoUltima,
} from "./resumen";
import "./gestion.css";

const SIN_RESPUESTA =
  "No se ha podido conectar con el servidor. Vuelve a intentarlo.";

type Campo = "habitacion" | "desde" | "hasta" | "formulario";

/** A qué campo va unido el error que devuelve la API. */
function campoDelError(texto: string): Campo {
  if (texto.includes("salida")) return "hasta";
  if (texto.includes("llegada")) return "desde";
  if (texto.includes("abitación")) return "habitacion";
  return "formulario";
}

/** "214003" → "2 1 4 0 0 3": el lector de pantalla lo dice cifra a cifra. */
function cifraACifra(codigo: string): string {
  return codigo.split("").join(" ");
}

function nombreHabitacion(habitacionId: string): string {
  return (
    semilla.habitaciones.find((h) => h.id === habitacionId)?.nombre ??
    `Habitación ${habitacionId}`
  );
}

/**
 * /gestion (SPEC-025): recepción da de alta una estancia, le da al huésped
 * el código de seis cifras y ve cómo van las estancias. Solo cuántos objetos
 * y avisos: ni alias, ni perfil, ni posiciones, ni el texto de los avisos.
 */
export function PanelRecepcion() {
  const rol = useRol();

  if (rol !== "recepcion") {
    return (
      <Pantalla titulo="Panel de recepción">
        <p className="mensaje">
          Este panel es solo para recepción. Elige «Recepción» en la portada
          para entrar.
        </p>
        <p>
          <Link to="/" className="enlace-suelto">
            Ir a la portada
          </Link>
        </p>
      </Pantalla>
    );
  }

  return <Panel />;
}

function Panel() {
  const habitaciones = semilla.habitaciones;
  const [habitacion, setHabitacion] = useState(habitaciones[0]?.id ?? "");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  // Cada fallo es un objeto nuevo, para devolver el foco al campo aunque se repita.
  const [error, setError] = useState<{ campo: Campo; texto: string } | null>(
    null,
  );
  const [enviando, setEnviando] = useState(false);
  const [creada, setCreada] = useState<RespuestaCrearEstancia | null>(null);

  const [estancias, setEstancias] = useState<ResumenEstancia[] | null>(null);
  const [errorLista, setErrorLista] = useState<string | null>(null);

  const ocupado = useRef(false);

  const id = useId();
  const ids = {
    habitacion: `${id}-habitacion`,
    desde: `${id}-desde`,
    hasta: `${id}-hasta`,
    error: `${id}-error`,
    ayudaFecha: `${id}-ayuda-fecha`,
    lista: `${id}-lista`,
  };

  // Cambiarla vuelve a pedir la lista.
  const [recarga, setRecarga] = useState(0);
  const cargar = () => setRecarga((n) => n + 1);

  useEffect(() => {
    let vigente = true;
    api.estancias().then(
      (lista) => {
        if (!vigente) return;
        setEstancias(lista);
        setErrorLista(null);
      },
      (e: unknown) => {
        if (vigente)
          setErrorLista(e instanceof FalloApi ? e.detail : SIN_RESPUESTA);
      },
    );
    return () => {
      vigente = false;
    };
  }, [recarga]);

  // El error ya está pintado y unido a su campo: el foco vuelve a él.
  useEffect(() => {
    if (!error || error.campo === "formulario") return;
    document.getElementById(ids[error.campo])?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    try {
      const respuesta = await api.crearEstancia({
        habitacion_id: habitacion,
        desde,
        hasta,
      });
      setError(null);
      setCreada(respuesta);
      anunciar(
        `Estancia creada en la ${nombreHabitacion(respuesta.estancia.habitacion_id)}. ` +
          `Código: ${cifraACifra(respuesta.codigo)}.`,
      );
      cargar();
    } catch (e) {
      const texto = e instanceof FalloApi ? e.detail : SIN_RESPUESTA;
      setError({ campo: campoDelError(texto), texto });
      anunciar(texto, { urgente: true });
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  function describe(campo: Campo): string | undefined {
    const ayuda = campo === "desde" || campo === "hasta" ? ids.ayudaFecha : "";
    const conError = error?.campo === campo ? ids.error : "";
    return [ayuda, conError].filter(Boolean).join(" ") || undefined;
  }

  function errorDe(campo: Campo) {
    if (error?.campo !== campo) return null;
    return (
      <p id={ids.error} className="error-campo">
        <span aria-hidden="true">⚠ </span>
        {error.texto}
      </p>
    );
  }

  return (
    <Pantalla titulo="Panel de recepción">
      <section aria-labelledby={`${id}-nueva`} className="gestion-bloque">
        <h2 id={`${id}-nueva`}>Nueva estancia</h2>
        <p className="ayuda">
          Al crearla, sale el código de seis cifras que el huésped escribe en su
          móvil para vincularse.
        </p>
        <form onSubmit={crear} noValidate className="gestion-form">
          <div className="gestion-campo">
            <label htmlFor={ids.habitacion}>Habitación</label>
            <select
              id={ids.habitacion}
              value={habitacion}
              onChange={(e) => setHabitacion(e.target.value)}
              aria-invalid={error?.campo === "habitacion" || undefined}
              aria-describedby={describe("habitacion")}
            >
              {habitaciones.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.nombre}
                </option>
              ))}
            </select>
            {errorDe("habitacion")}
          </div>
          {/* Texto y no type="date": el selector de fecha del navegador parte
              el campo en día, mes y año, y el Tab no sigue el orden. */}
          <p id={ids.ayudaFecha} className="ayuda">
            Las fechas, como año-mes-día: por ejemplo 2026-12-03.
          </p>
          <div className="gestion-campo">
            <label htmlFor={ids.desde}>Llegada</label>
            <input
              id={ids.desde}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              aria-invalid={error?.campo === "desde" || undefined}
              aria-describedby={describe("desde")}
            />
            {errorDe("desde")}
          </div>
          <div className="gestion-campo">
            <label htmlFor={ids.hasta}>Salida</label>
            <input
              id={ids.hasta}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              aria-invalid={error?.campo === "hasta" || undefined}
              aria-describedby={describe("hasta")}
            />
            {errorDe("hasta")}
          </div>
          {errorDe("formulario")}
          <button type="submit" aria-disabled={enviando || undefined}>
            {enviando ? "Creando…" : "Crear estancia"}
          </button>
        </form>

        {creada && (
          <div className="gestion-codigo">
            <p>
              Estancia creada en la{" "}
              {nombreHabitacion(creada.estancia.habitacion_id)}.{" "}
              {textoFechas(creada.estancia)}.
            </p>
            <p>
              Código para el huésped:{" "}
              <strong className="codigo-grande">{creada.codigo}</strong>
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby={ids.lista} className="gestion-bloque">
        <h2 id={ids.lista}>Estancias</h2>
        {errorLista && (
          <div className="mensaje">
            <p className="error-campo">
              <span aria-hidden="true">⚠ </span>
              {errorLista}
            </p>
            <button type="button" onClick={cargar}>
              Volver a cargar
            </button>
          </div>
        )}
        {!estancias && !errorLista && <p>Cargando estancias…</p>}
        {estancias && estancias.length === 0 && (
          <p>Todavía no hay ninguna estancia.</p>
        )}
        {estancias && estancias.length > 0 && (
          <ul className="gestion-lista">
            {estancias.map((e) => (
              <li key={e.estancia.id}>
                <article aria-labelledby={`${id}-${e.estancia.id}`}>
                  <h3 id={`${id}-${e.estancia.id}`}>
                    {nombreHabitacion(e.estancia.habitacion_id)} · código{" "}
                    {e.codigo}
                  </h3>
                  <dl>
                    <div>
                      <dt>Fechas</dt>
                      <dd>{textoFechas(e.estancia)}</dd>
                    </div>
                    <div>
                      <dt>Estado</dt>
                      <dd>{textoEstado(e.estancia.estado)}</dd>
                    </div>
                    <div>
                      <dt>Última revisión</dt>
                      <dd>{textoUltima(e.ultima_intervencion)}</dd>
                    </div>
                    <div>
                      <dt>Objetos</dt>
                      <dd>{textoObjetos(e.objetos)}</dd>
                    </div>
                    <div>
                      <dt>Avisos al huésped</dt>
                      <dd>{textoAvisos(e.avisos)}</dd>
                    </div>
                  </dl>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Pantalla>
  );
}
