import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link, Navigate, useLocation } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { leerCodigoEstancia, suscribir } from "../api/sesion";
import { Pantalla } from "../comun/Pantalla";
import type { Estado, Habitacion, ObjetoEstancia } from "../contrato/tipos";
import { NOMBRE_CLASE } from "../personal/clases";
import { LectorQR } from "../qr/LectorQR";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { decir } from "../voz/decir";
import { fraseSinRed } from "./inicio";
import {
  agrupar,
  etiquetaDeBusqueda,
  fraseAlLeer,
  fraseObjeto,
} from "./consulta";
import { SONDEO_MS } from "./sondeo";
import "./inicio.css";
import "./objetos.css";

/** `/huesped/objetos`: «¿Qué hay aquí?» y «¿Dónde está…?» (SPEC-017). */
export function Objetos() {
  const codigo = useSyncExternalStore(suscribir, leerCodigoEstancia);
  if (!codigo) return <Navigate to="/huesped/vincular" replace />;
  return <ListaObjetos key={codigo} codigo={codigo} />;
}

interface Datos {
  habitacion: Habitacion;
  estado: Estado;
  /** Cuándo se supo, en ISO. */
  hora: string;
}

/** Sin respuesta, o un error del servidor: se sigue con lo último que se sabe. */
function esSinRed(error: unknown): boolean {
  return (
    !(error instanceof FalloApi) || error.estado === 0 || error.estado >= 500
  );
}

/**
 * Trae la habitación y el estado, y vuelve a preguntar cada 10 segundos con
 * la pestaña a la vista: así las frases están al día cuando se piden.
 */
function useDatos(codigo: string) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [sinRed, setSinRed] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    let parado = false;
    let temporizador: number | undefined;
    let conocida: { estanciaId: string; habitacion: Habitacion } | null = null;

    async function traer() {
      try {
        // La sesión solo guarda el código: la estancia y la habitación salen
        // de vincular, que no cambia nada en el servidor (como en SPEC-014).
        if (!conocida) {
          const { estancia, habitacion } = await api.vincular(codigo);
          conocida = { estanciaId: estancia.id, habitacion };
        }
        const estado = await api.estado(conocida.estanciaId);
        if (parado) return;
        setDatos({
          habitacion: conocida.habitacion,
          estado,
          hora: new Date().toISOString(),
        });
        setSinRed(false);
      } catch (error) {
        if (parado) return;
        if (esSinRed(error)) setSinRed(true);
        else setFallo((error as FalloApi).detail);
      }
    }

    function programar() {
      window.clearTimeout(temporizador);
      if (parado || document.hidden) return;
      temporizador = window.setTimeout(
        () => void traer().then(programar),
        SONDEO_MS,
      );
    }

    function alCambiarVisibilidad() {
      if (!document.hidden) void traer().then(programar);
      else window.clearTimeout(temporizador);
    }

    void traer().then(programar);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      parado = true;
      window.clearTimeout(temporizador);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [codigo]);

  return { datos, sinRed, fallo };
}

function ListaObjetos({ codigo }: { codigo: string }) {
  const id = useId();
  const { search } = useLocation();
  const { datos, sinRed, fallo } = useDatos(codigo);
  const [lectura, setLectura] = useState<string | null>(null);
  // La etiqueta con la que se ha llegado desde la cámara del sistema: se dice
  // una vez, en cuanto se sabe qué hay.
  const pendiente = useRef<EtiquetaQR | null>(etiquetaDeBusqueda(search));

  function leer(etiqueta: EtiquetaQR, estado: Estado) {
    const frase = fraseAlLeer(etiqueta, estado);
    setLectura(frase);
    decir(frase);
  }

  useEffect(() => {
    if (!datos || !pendiente.current) return;
    const frase = fraseAlLeer(pendiente.current, datos.estado);
    pendiente.current = null;
    setLectura(frase);
    decir(frase);
  }, [datos]);

  const grupos = datos ? agrupar(datos.habitacion, datos.estado.objetos) : null;

  return (
    <Pantalla titulo="Tus objetos">
      <p>
        Escanea la etiqueta de una zona para oír qué hay en ella, o pulsa un
        objeto para oír dónde está.
      </p>

      {!datos && !fallo && !sinRed && <p>Cargando tus objetos…</p>}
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
      {sinRed && (
        <p className="sin-red">
          <span aria-hidden="true">⚠ </span>
          {fraseSinRed(datos?.hora ?? null)}
        </p>
      )}

      {/* La lectura no la anuncia el lector QR: la respuesta es lo que se dice. */}
      <LectorQR
        anunciarLectura={false}
        entradaManual={false}
        onLeida={(etiqueta) => {
          if (datos) leer(etiqueta, datos.estado);
          else
            decir(
              "Todavía se están cargando tus objetos. Vuelve a escanear en un momento.",
            );
        }}
      />
      {lectura && (
        <p className="lectura">
          <strong>Al escanear:</strong> {lectura}
        </p>
      )}

      {datos &&
        grupos &&
        grupos.areas.map((area) => (
          <section key={area.area} aria-labelledby={`${id}-${area.area}`}>
            <h2 id={`${id}-${area.area}`}>{area.titulo}</h2>
            {area.zonas.map((grupo) => (
              <section
                key={grupo.zona.id}
                aria-labelledby={`${id}-${grupo.zona.id}`}
              >
                <h3 id={`${id}-${grupo.zona.id}`}>{grupo.titulo}</h3>
                <ListaDeZona estado={datos.estado} objetos={grupo.objetos} />
              </section>
            ))}
          </section>
        ))}

      {datos && grupos && grupos.sinZona.length > 0 && (
        <section aria-labelledby={`${id}-sin-zona`}>
          <h2 id={`${id}-sin-zona`}>Sin sitio anotado</h2>
          <ListaDeZona estado={datos.estado} objetos={grupos.sinZona} />
        </section>
      )}

      <div className="botonera">
        <Link className="boton boton-secundario" to="/huesped">
          Volver a tu habitación
        </Link>
        <Link className="boton boton-secundario" to="/huesped/privacidad">
          Privacidad
        </Link>
      </div>
    </Pantalla>
  );
}

/** Cada objeto, su botón y su frase escrita: el lector los recorre uno a uno. */
function ListaDeZona({
  estado,
  objetos,
}: {
  estado: Estado;
  objetos: ObjetoEstancia[];
}) {
  if (objetos.length === 0) return <p>No hay nada anotado.</p>;
  return (
    <ul className="objetos">
      {objetos.map((objeto) => {
        const frase = fraseObjeto(estado, objeto);
        return (
          <li key={objeto.id}>
            <button type="button" onClick={() => decir(frase)}>
              {NOMBRE_CLASE[objeto.clase]}
            </button>
            <p>{frase}</p>
          </li>
        );
      })}
    </ul>
  );
}
