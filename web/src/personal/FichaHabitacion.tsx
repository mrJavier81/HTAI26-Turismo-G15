import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import { useRol } from "../comun/roles";
import type { CuerpoIntervencion, Ficha, Habitacion } from "../contrato/tipos";
import {
  anuncioFicha,
  rutaIntervencion,
  type EstadoFicha,
  type EstadoIntervencion,
} from "./ficha";
import { eligeZonas } from "./mantenimiento";
import { VistaFicha } from "./VistaFicha";

type Carga =
  | { clave: string; habitacion: Habitacion; ficha: Ficha }
  | { clave: string; fallo: FalloApi };

/** Cuánto se queda el aviso de carga: lo justo para que se lea, y luego no estorba. */
const DURACION_AVISO_MS = 8000;

function comoFallo(error: unknown): FalloApi {
  return error instanceof FalloApi
    ? error
    : new FalloApi(0, "No se ha podido cargar la ficha.");
}

/** `/personal/habitacion/:habitacion`: la ficha, con «Empezar» o «Continuar». */
export function FichaHabitacion() {
  const { habitacion: habitacionId = "" } = useParams();
  const navegar = useNavigate();
  const rol = useRol();
  const { pathname, state } = useLocation();
  // Si se llega leyendo un QR, el primer aviso de carga lo dice. Se gasta en
  // ese aviso, y se borra del historial para que volver atrás a la ficha no
  // diga «Etiqueta leída» otra vez.
  const leidaQr = useRef((state as EstadoFicha | null)?.leidaQr === true);
  const [intento, setIntento] = useState(0);
  const [carga, setCarga] = useState<Carga | null>(null);
  const [empezando, setEmpezando] = useState(false);
  const [falloEmpezar, setFalloEmpezar] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ clave: string; texto: string } | null>(
    null,
  );

  // Cada habitación e intento tienen su clave: lo que llega de una petición
  // anterior no se pinta, y mientras tanto la pantalla dice que está cargando.
  const clave = `${habitacionId}#${intento}`;

  useEffect(() => {
    if (leidaQr.current) navegar(pathname, { replace: true, state: null });
  }, [navegar, pathname]);

  useEffect(() => {
    let vigente = true;
    let quitarAviso: number | undefined;
    Promise.all([api.habitacion(habitacionId), api.ficha(habitacionId)]).then(
      ([habitacion, ficha]) => {
        if (!vigente) return;
        setCarga({ clave, habitacion, ficha });
        setAviso({
          clave,
          texto: anuncioFicha(habitacion, ficha, leidaQr.current),
        });
        leidaQr.current = false;
        quitarAviso = window.setTimeout(
          () => setAviso(null),
          DURACION_AVISO_MS,
        );
      },
      (error: unknown) => {
        if (vigente) setCarga({ clave, fallo: comoFallo(error) });
      },
    );
    return () => {
      vigente = false;
      window.clearTimeout(quitarAviso);
    };
  }, [clave, habitacionId]);

  async function empezar(
    estanciaId: string,
    habitacion: Habitacion,
    cuerpo?: CuerpoIntervencion,
  ) {
    setEmpezando(true);
    setFalloEmpezar(null);
    try {
      // Sin cuerpo, todas las zonas: limpieza. Con él, las que ha elegido
      // mantenimiento (SPEC-022).
      const intervencion = await (cuerpo
        ? api.crearIntervencion(estanciaId, cuerpo)
        : api.crearIntervencion(estanciaId));
      const destino = rutaIntervencion(intervencion);
      if (destino) {
        const estado: EstadoIntervencion = { habitacion };
        navegar(destino, { state: estado });
        return;
      }
      setFalloEmpezar(
        "La intervención ya estaba cerrada. Vuelve a pulsar «Empezar».",
      );
    } catch (error) {
      setFalloEmpezar(
        `${comoFallo(error).detail} Vuelve a pulsar «Empezar» cuando se pueda.`,
      );
    }
    setEmpezando(false);
  }

  const actual = carga?.clave === clave ? carga : null;

  return (
    <Pantalla titulo={`Habitación ${habitacionId}`}>
      {/* Aviso de que la ficha ha cargado, para el lector de pantalla. Va en
          un role="alert" que se inserta al cargar: al escanear la puerta se
          llega aquí sin un toque, y VoiceOver en iPhone no leía ni el título
          enfocado ni la región aria-live global. Lo que dice ya se ve en el
          resumen de arriba, por eso va oculto a la vista. */}
      {aviso?.clave === clave && (
        <p role="alert" className="solo-lector">
          {aviso.texto}
        </p>
      )}
      {!actual && <p>Cargando la ficha…</p>}

      {actual && "fallo" in actual && (
        <>
          <p role="alert" className="error-campo">
            {actual.fallo.detail}
          </p>
          <div className="ficha-accion">
            {actual.fallo.estado !== 404 && (
              <button
                type="button"
                onClick={() => {
                  // El botón desaparece mientras carga: el foco vuelve al título.
                  document.querySelector<HTMLElement>("main h1")?.focus();
                  setIntento((n) => n + 1);
                }}
              >
                Reintentar
              </button>
            )}
            <Link className="boton boton-secundario" to="/personal">
              Escanear otra habitación
            </Link>
          </div>
        </>
      )}

      {actual && "ficha" in actual && (
        <VistaFicha
          habitacion={actual.habitacion}
          ficha={actual.ficha}
          empezando={empezando}
          falloEmpezar={falloEmpezar}
          elegirZonas={eligeZonas(rol)}
          onEmpezar={(estanciaId, cuerpo) =>
            void empezar(estanciaId, actual.habitacion, cuerpo)
          }
        />
      )}
    </Pantalla>
  );
}
