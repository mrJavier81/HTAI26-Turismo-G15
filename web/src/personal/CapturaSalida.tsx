// `/personal/intervencion/:id/salida`: la captura de salida y el checklist
// (SPEC-011).
//
// Rosa ha terminado de limpiar: vuelve a hacer una foto por zona y el servidor
// dice qué está en su sitio y qué no. Aquí no se compara nada: el checklist
// llega en la respuesta de cada captura y, al recargar, de `GET …/checklist`.
//
// La habitación llega como en la captura de entrada: de `location.state` o de
// lo recordado en el dispositivo. La miniatura de entrada de cada zona sale
// del almacén local; si este móvil no la tiene, el ítem va sin ella.

import { useCallback, useEffect, useId, useState } from "react";
import { Link, useLocation, useParams } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import type {
  Checklist,
  Habitacion,
  ItemChecklist,
  Zona,
} from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import {
  capitalizar,
  cuerpoCaptura,
  fraseFaltan,
  zonasQueFaltan,
  type DeteccionObjeto,
} from "./captura";
import {
  agruparChecklist,
  altMiniatura,
  anuncioCaptura,
  ESTADO_ITEM,
  fraseProgreso,
  hayQueRecolocar,
  resuelto,
} from "./checklist";
import type { EstadoIntervencion } from "./ficha";
import {
  leerCapturas,
  leerHabitacionDe,
  recordarHabitacion,
} from "./miniaturas";
import { ObjetoConNivel } from "./ObjetoConNivel";
import { PasoZona } from "./PasoZona";
import "./personal.css";

type Carga =
  | { clave: string; fallo: string; reintentar: boolean }
  | {
      clave: string;
      habitacion: Habitacion;
      checklist: Checklist;
      /** La miniatura de entrada de cada zona que este móvil guarda. */
      miniaturas: Record<string, Blob>;
    };

export function CapturaSalida() {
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
      api.checklist(id),
      leerCapturas(id, "entrada"),
    ]).then(
      ([habitacion, checklist, locales]) => {
        if (!vigente) return;
        if (checklist.intervencion.fase === "cerrada") {
          setCarga({
            clave,
            reintentar: false,
            fallo:
              "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva desde la ficha.",
          });
          return;
        }
        const miniaturas: Record<string, Blob> = {};
        for (const captura of locales) {
          if (captura.miniatura)
            miniaturas[captura.zona_id] = captura.miniatura;
        }
        setCarga({ clave, habitacion, checklist, miniaturas });
      },
      (error: unknown) => {
        if (!vigente) return;
        // Un 4xx dice qué toca hacer (fijar la referencia, abrir otra):
        // repetir la petición no lo arregla.
        const delCliente =
          error instanceof FalloApi &&
          error.estado >= 400 &&
          error.estado < 500;
        setCarga({
          clave,
          reintentar: !delCliente,
          fallo:
            error instanceof FalloApi
              ? error.detail
              : "No se ha podido cargar el checklist.",
        });
      },
    );
    return () => {
      vigente = false;
    };
  }, [clave, id, habitacionId]);

  const actual = carga?.clave === clave ? carga : null;

  return (
    <Pantalla titulo="Captura de salida">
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

      {habitacionId && !actual && <p>Cargando el checklist…</p>}

      {actual && "fallo" in actual && (
        <>
          <p role="alert" className="mensaje error-campo">
            <span aria-hidden="true">⚠️ </span>
            {actual.fallo}
          </p>
          <div className="acciones">
            {actual.reintentar && (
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
        <Salida
          key={actual.clave}
          intervencionId={id}
          habitacion={actual.habitacion}
          checklistInicial={actual.checklist}
          miniaturas={actual.miniaturas}
        />
      )}
    </Pantalla>
  );
}

interface PropsSalida {
  intervencionId: string;
  habitacion: Habitacion;
  checklistInicial: Checklist;
  miniaturas: Record<string, Blob>;
}

function Salida({
  intervencionId,
  habitacion,
  checklistInicial,
  miniaturas,
}: PropsSalida) {
  const [checklist, setChecklist] = useState(checklistInicial);
  const idCierre = useId();

  const { intervencion, items } = checklist;
  const grupos = agruparChecklist(items, habitacion.zonas);
  const faltan = zonasQueFaltan(
    habitacion,
    intervencion.zonas,
    intervencion.zonas_capturadas,
  );
  const todoResuelto = items.every(resuelto);

  // Solo sube el JSON de las detecciones. La foto de salida no se guarda: la
  // guía es la de entrada.
  async function aceptarZona(zona: Zona, detecciones: DeteccionObjeto[]) {
    const nuevo = await api.capturarSalida(
      intervencionId,
      zona.id,
      cuerpoCaptura(detecciones),
    );
    anunciar(anuncioCaptura(zona, checklist.items, nuevo.items));
    setChecklist(nuevo);
  }

  return (
    <>
      <p>
        Habitación {habitacion.id} · <strong>{fraseProgreso(items)}</strong>.
      </p>

      <PasoZona
        habitacion={habitacion}
        zonas={intervencion.zonas}
        capturadas={intervencion.zonas_capturadas}
        onAceptar={aceptarZona}
      />

      <section>
        <h2>Checklist</h2>
        {items.length === 0 && (
          <p>No hay objetos que revisar en esta intervención.</p>
        )}
        {grupos.map((grupo) => (
          <section key={grupo.zona?.id ?? ""} className="checklist-zona">
            <h3>{grupo.zona ? capitalizar(grupo.zona.nombre) : "Otra zona"}</h3>
            <ul className="checklist-items">
              {grupo.items.map((item) => (
                <ItemDelChecklist
                  key={item.objeto_id}
                  item={item}
                  zona={grupo.zona}
                  miniatura={miniaturas[item.esperado.zona_id] ?? null}
                />
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section>
        <h2>Cierre</h2>
        <p id={idCierre}>
          {faltan.length > 0
            ? `${fraseFaltan(faltan)} `
            : "Todas las zonas están capturadas. "}
          {todoResuelto
            ? "Todo está en su sitio."
            : "Lo que no puedas dejar en su sitio se resuelve en el cierre."}
        </p>
        <div className="acciones">
          <Link
            className="boton"
            to={`/personal/intervencion/${encodeURIComponent(intervencionId)}/cierre`}
            state={{ habitacion } satisfies EstadoIntervencion}
            aria-describedby={idCierre}
          >
            Ir al cierre
          </Link>
        </div>
      </section>
    </>
  );
}

interface PropsItem {
  item: ItemChecklist;
  zona: Zona | null;
  miniatura: Blob | null;
}

/** Un ítem: el objeto, su estado con icono y palabra y, si hay que recolocarlo, cómo. */
function ItemDelChecklist({ item, zona, miniatura }: PropsItem) {
  const estado = ESTADO_ITEM[item.estado];
  const recolocar = hayQueRecolocar(item);
  const imprescindible = item.nivel === "imprescindible";

  return (
    <li className={imprescindible ? "item-imprescindible" : undefined}>
      {/* De los niveles solo se destaca el imprescindible. */}
      <ObjetoConNivel
        clase={item.clase}
        nivel={imprescindible ? item.nivel : null}
      />
      <p className={`estado-item estado-item-${item.estado}`}>
        <span aria-hidden="true">{estado.icono} </span>
        {estado.palabra}
      </p>
      {recolocar && item.instruccion && <p>{item.instruccion}</p>}
      {recolocar && miniatura && zona && (
        <figure className="checklist-miniatura">
          <MiniaturaEntrada foto={miniatura} alt={altMiniatura(zona)} />
          <figcaption>Así estaba al entrar</figcaption>
        </figure>
      )}
    </li>
  );
}

/**
 * La miniatura de entrada de una zona. La dirección local (blob:) se crea al
 * pintar la imagen y se libera al quitarla.
 */
function MiniaturaEntrada({ foto, alt }: { foto: Blob; alt: string }) {
  const conFoto = useCallback(
    (imagen: HTMLImageElement | null) => {
      if (!imagen) return;
      const url = URL.createObjectURL(foto);
      imagen.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [foto],
  );
  return <img ref={conFoto} className="miniatura" alt={alt} />;
}
