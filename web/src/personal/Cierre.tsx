// `/personal/intervencion/:id/cierre`: confirmaciones y cierre (SPEC-012).
//
// Lo que la foto no resuelve, Rosa lo resuelve aquí con un toque: «Hecho»,
// «Cambio justificado» o «Despejado». Y cierra la habitación. Qué bloquea el
// cierre lo decide el servidor: cada respuesta trae el checklist con sus
// `bloqueos`, y esta pantalla solo los enseña y los anuncia.
//
// La habitación llega como en las capturas: de `location.state` o de lo
// recordado en el dispositivo. Al cerrar se borra de este móvil todo lo que
// guardaba de la intervención.

import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import type {
  Aviso,
  Checklist,
  ClaseObstaculo,
  CuerpoConfirmacion,
  Habitacion,
  Intervencion,
  ItemChecklist,
  Motivo,
  PasoChecklist,
  Zona,
} from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import { capitalizar, NOMBRE_OBJETO } from "./captura";
import {
  agruparChecklist,
  ESTADO_ITEM,
  fraseProgreso,
  resuelto,
} from "./checklist";
import {
  anuncioBloqueos,
  anuncioCerrada,
  anuncioConfirmacion,
  anuncioPaso,
  anuncioSinMotivo,
  AVISO_ENVIADO,
  cuerpoCerrar,
  errorSinMotivo,
  ESTADO_PASO,
  INTERVENCION_CERRADA,
  MOTIVOS_PENDIENTE,
  NO_SE_PUEDE_CERRAR,
  nombrePaso,
  palabraEstado,
  palabraPaso,
  pasoSinDespejar,
  pidenMotivo,
  preguntaMotivo,
  sinMotivo,
  zonaNueva,
  zonasNuevas,
} from "./confirmaciones";
import type { EstadoIntervencion } from "./ficha";
import { FotoPaso } from "./FotoPaso";
import {
  admiteAccionesDeMantenimiento,
  cuerpoNoDisponible,
  cuerpoSustituido,
  LARGO_NOTA,
  motivosDe,
  NO_DISPONIBLE,
  SUSTITUIDO,
} from "./mantenimiento";
import {
  borrarCapturas,
  leerCapturas,
  leerHabitacionDe,
  recordarHabitacion,
} from "./miniaturas";
import { ObjetoConNivel } from "./ObjetoConNivel";
import { anuncioFotoPaso, cuerpoPaso } from "./pasos";
import "./personal.css";

type Carga =
  | { clave: string; fallo: string; reintentar: boolean }
  | { clave: string; habitacion: Habitacion; checklist: Checklist };

export function Cierre() {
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
    Promise.all([api.habitacion(habitacionId), api.checklist(id)]).then(
      ([habitacion, checklist]) => {
        if (!vigente) return;
        // Cerrada desde otro móvil, o recargada después de cerrar: aquí ya no
        // tiene que quedar nada suyo.
        if (checklist.intervencion.fase === "cerrada") void borrarCapturas(id);
        setCarga({ clave, habitacion, checklist });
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
              : "No se ha podido cargar el cierre.",
        });
      },
    );
    return () => {
      vigente = false;
    };
  }, [clave, id, habitacionId]);

  const actual = carga?.clave === clave ? carga : null;

  return (
    <Pantalla titulo="Confirmaciones y cierre">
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

      {habitacionId && !actual && <p>Cargando el cierre…</p>}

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
        <Revision
          key={actual.clave}
          intervencionId={id}
          habitacion={actual.habitacion}
          checklistInicial={actual.checklist}
        />
      )}
    </Pantalla>
  );
}

/** Dónde ha fallado la última petición, para enseñar el error junto a lo que se tocó. */
interface Fallo {
  donde: string;
  texto: string;
}

/** Lo que queda al cerrar: el aviso y si este móvil ya no guarda nada. */
interface Resultado {
  aviso: Aviso;
  sinFotos: boolean;
}

interface PropsRevision {
  intervencionId: string;
  habitacion: Habitacion;
  checklistInicial: Checklist;
}

function Revision({
  intervencionId,
  habitacion,
  checklistInicial,
}: PropsRevision) {
  const [checklist, setChecklist] = useState(checklistInicial);
  const [cerrada, setCerrada] = useState<Resultado | null>(null);
  const [fallo, setFallo] = useState<Fallo | null>(null);
  /** El motivo elegido para cada importante que se queda sin resolver. */
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  /** Se ha pulsado «Habitación revisada» sin poder cerrar: los bloqueos pasan a ser un error. */
  const [intentado, setIntentado] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const base = useId();
  // Una petición cada vez. Los botones no se desactivan: perderían el foco.
  const ocupado = useRef(false);
  // Al resolverse, un ítem pierde sus botones; el foco pasa al propio ítem
  // para que el teclado y el lector sigan desde ahí.
  const focoPendiente = useRef<string | null>(null);

  useEffect(() => {
    const destino = focoPendiente.current;
    if (!destino) return;
    focoPendiente.current = null;
    document.getElementById(destino)?.focus();
  }, [checklist]);

  const { items, pasos, bloqueos } = checklist;
  const grupos = agruparChecklist(items, habitacion.zonas);
  const conMotivo = pidenMotivo(checklist);
  const idItem = (item: ItemChecklist) => `${base}-item-${item.objeto_id}`;
  const idPaso = (paso: PasoChecklist) => `${base}-paso-${paso.paso_id}`;
  const idMotivo = (item: ItemChecklist) => `${base}-motivo-${item.objeto_id}`;
  const idCerrar = `${base}-cerrar`;
  const rutaSalida = `/personal/intervencion/${encodeURIComponent(intervencionId)}/salida`;

  /** Manda una confirmación o una zona de paso y enseña el checklist que vuelve. */
  async function enviar(
    donde: string,
    peticion: () => Promise<Checklist>,
    anuncio: (nuevo: Checklist) => string,
  ) {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(null);
    try {
      const nuevo = await peticion();
      focoPendiente.current = donde;
      setChecklist(nuevo);
      anunciar(anuncio(nuevo));
    } catch (error) {
      const texto =
        error instanceof FalloApi
          ? error.detail
          : "No se ha podido guardar. Vuelve a intentarlo.";
      setFallo({ donde, texto });
      anunciar(texto, { urgente: true });
    }
    ocupado.current = false;
  }

  function confirmar(item: ItemChecklist, cuerpo: CuerpoConfirmacion) {
    void enviar(
      idItem(item),
      () => api.confirmar(intervencionId, cuerpo),
      (nuevo) =>
        anuncioConfirmacion(
          nuevo.items.find((i) => i.objeto_id === item.objeto_id) ?? item,
          nuevo.items,
          nuevo.intervencion.rol,
        ),
    );
  }

  function despejar(paso: PasoChecklist) {
    void enviar(
      idPaso(paso),
      () =>
        api.marcarPaso(intervencionId, paso.paso_id, {
          despejado: true,
          obstaculos: [],
        }),
      (nuevo) =>
        anuncioPaso(
          nuevo.pasos.find((p) => p.paso_id === paso.paso_id) ?? paso,
        ),
    );
  }

  /** El resultado de la foto de un paso (SPEC-021): solo el estado y los obstáculos. */
  function fotoPaso(paso: PasoChecklist, obstaculos: ClaseObstaculo[]) {
    return enviar(
      idPaso(paso),
      () =>
        api.marcarPaso(intervencionId, paso.paso_id, cuerpoPaso(obstaculos)),
      (nuevo) =>
        anuncioFotoPaso(
          nuevo.pasos.find((p) => p.paso_id === paso.paso_id) ?? paso,
        ),
    );
  }

  async function cerrar() {
    if (ocupado.current) return;
    setFallo(null);
    // El botón siempre se puede pulsar: si no se puede cerrar, dice por qué.
    if (bloqueos.length) {
      setIntentado(true);
      anunciar(anuncioBloqueos(bloqueos), { urgente: true });
      return;
    }
    const faltan = sinMotivo(checklist, motivos);
    if (faltan.length) {
      setIntentado(true);
      anunciar(anuncioSinMotivo(faltan), { urgente: true });
      // Como en un formulario: el foco va a la primera pregunta sin responder.
      document.getElementById(`${idMotivo(faltan[0])}-0`)?.focus();
      return;
    }

    ocupado.current = true;
    setCerrando(true);
    try {
      const { aviso } = await api.cerrar(
        intervencionId,
        cuerpoCerrar(checklist, motivos),
      );
      await borrarCapturas(intervencionId);
      const quedan = await leerCapturas(intervencionId);
      setCerrada({ aviso, sinFotos: quedan.length === 0 });
      anunciar(anuncioCerrada(aviso));
    } catch (error) {
      const texto =
        error instanceof FalloApi
          ? [error.detail, ...error.bloqueos].join(" ")
          : "No se ha podido cerrar la habitación. Vuelve a intentarlo.";
      setIntentado(true);
      setFallo({ donde: idCerrar, texto });
      anunciar(texto, { urgente: true });
      // Un 409 dice que el servidor sabe algo que esta pantalla no (otro
      // móvil, por ejemplo): se le vuelve a pedir el checklist.
      if (error instanceof FalloApi && error.estado === 409) {
        api.checklist(intervencionId).then(setChecklist, () => undefined);
      }
    }
    setCerrando(false);
    ocupado.current = false;
  }

  if (cerrada) return <Cerrada habitacion={habitacion} cerrada={cerrada} />;

  if (checklist.intervencion.fase === "cerrada") {
    return (
      <>
        <p>
          <span aria-hidden="true">🔒 </span>
          {INTERVENCION_CERRADA}
        </p>
        <div className="acciones">
          <Link className="boton" to={`/personal/habitacion/${habitacion.id}`}>
            Volver a la ficha
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <p>
        Habitación {habitacion.id} · <strong>{fraseProgreso(items)}</strong>.
      </p>

      <section>
        <h2>Objetos</h2>
        {items.length === 0 && (
          <p>No hay objetos que revisar en esta intervención.</p>
        )}
        {grupos.map((grupo) => (
          <section key={grupo.zona?.id ?? ""} className="checklist-zona">
            <h3>{grupo.zona ? capitalizar(grupo.zona.nombre) : "Otra zona"}</h3>
            <ul className="checklist-items">
              {grupo.items.map((item) => (
                <ItemCierre
                  key={item.objeto_id}
                  id={idItem(item)}
                  item={item}
                  zonas={habitacion.zonas}
                  rol={checklist.intervencion.rol}
                  fallo={fallo?.donde === idItem(item) ? fallo.texto : null}
                  onConfirmar={(cuerpo) => confirmar(item, cuerpo)}
                />
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section>
        <h2>Zonas de paso</h2>
        {pasos.length === 0 && (
          <p>Esta habitación no tiene zonas de paso que revisar.</p>
        )}
        <ul className="checklist-items">
          {pasos.map((paso) => (
            <PasoCierre
              key={paso.paso_id}
              id={idPaso(paso)}
              paso={paso}
              habitacion={habitacion}
              fallo={fallo?.donde === idPaso(paso) ? fallo.texto : null}
              onDespejar={() => despejar(paso)}
              onFoto={(obstaculos) => fotoPaso(paso, obstaculos)}
            />
          ))}
        </ul>
      </section>

      <section>
        <h2>Cierre</h2>
        {bloqueos.length > 0 && (
          <div className={intentado ? "mensaje error-campo" : "mensaje"}>
            <p>
              {intentado && <span aria-hidden="true">⚠️ </span>}
              {intentado ? NO_SE_PUEDE_CERRAR : "Antes de cerrar:"}
            </p>
            {/* Las frases son del servidor. */}
            <ul className="lista-bloqueos">
              {bloqueos.map((bloqueo) => (
                <li key={bloqueo}>{bloqueo}</li>
              ))}
            </ul>
          </div>
        )}

        {conMotivo.map((item) => {
          const elegido = motivos[item.objeto_id];
          const idError = `${idMotivo(item)}-error`;
          const conError = intentado && !elegido;
          return (
            <fieldset key={item.objeto_id} className="motivo-pendiente">
              <legend>{preguntaMotivo(item)}</legend>
              {MOTIVOS_PENDIENTE.map((motivo, n) => (
                <label key={motivo} className="opcion-motivo">
                  <input
                    type="radio"
                    id={`${idMotivo(item)}-${n}`}
                    name={idMotivo(item)}
                    value={motivo}
                    checked={elegido === motivo}
                    aria-describedby={conError ? idError : undefined}
                    onChange={() =>
                      setMotivos((m) => ({ ...m, [item.objeto_id]: motivo }))
                    }
                  />
                  <span>{motivo}</span>
                </label>
              ))}
              {conError && (
                <p id={idError} className="error-campo">
                  <span aria-hidden="true">⚠️ </span>
                  {errorSinMotivo(item)}
                </p>
              )}
            </fieldset>
          );
        })}

        <p id={`${idCerrar}-aviso`}>
          {bloqueos.length === 0 && conMotivo.length === 0 && (
            <>Todo está resuelto. </>
          )}
          Al cerrar, el huésped recibe el aviso y esta intervención ya no se
          puede cambiar.
        </p>
        <div className="acciones">
          <button
            type="button"
            aria-describedby={`${idCerrar}-aviso`}
            onClick={() => void cerrar()}
          >
            <span aria-hidden="true">✅</span>{" "}
            {cerrando ? "Cerrando…" : "Habitación revisada"}
          </button>
          <Link
            className="boton boton-secundario"
            to={rutaSalida}
            state={{ habitacion } satisfies EstadoIntervencion}
          >
            Volver a la captura de salida
          </Link>
        </div>
        {fallo?.donde === idCerrar && (
          <p className="mensaje error-campo">
            <span aria-hidden="true">⚠️ </span>
            {fallo.texto}
          </p>
        )}
      </section>
    </>
  );
}

interface PropsItem {
  id: string;
  item: ItemChecklist;
  zonas: Zona[];
  /** De quién es la intervención: mantenimiento tiene dos acciones más. */
  rol: Intervencion["rol"];
  fallo: string | null;
  onConfirmar: (cuerpo: CuerpoConfirmacion) => void;
}

/**
 * Un ítem con su estado y, mientras siga sin resolver, sus dos acciones:
 * «Hecho» (un toque) y «Cambio justificado» (el motivo y, si la pide, la zona).
 *
 * En una intervención de mantenimiento, los objetos del hotel llevan además
 * «Sustituido» (un toque) y «No disponible» (con una nota opcional), también
 * cuando la foto los ha visto en su sitio (SPEC-022).
 */
function ItemCierre({ id, item, zonas, rol, fallo, onConfirmar }: PropsItem) {
  const [justificando, setJustificando] = useState(false);
  const [retirando, setRetirando] = useState(false);
  const [nota, setNota] = useState("");
  const idPanel = useId();
  const idRetirar = useId();
  const estado = ESTADO_ITEM[item.estado];
  const imprescindible = item.nivel === "imprescindible";
  const sinResolver = !resuelto(item);
  const deMantenimiento = admiteAccionesDeMantenimiento(item, rol);
  const nueva = zonaNueva(item, zonas);
  // Hay un «Hecho» por ítem: el lector de pantalla oye también de cuál es.
  const deQuien = (
    <span className="solo-lector">: {NOMBRE_OBJETO[item.clase]}</span>
  );

  return (
    <li
      id={id}
      tabIndex={-1}
      className={imprescindible ? "item-imprescindible" : undefined}
    >
      <ObjetoConNivel
        clase={item.clase}
        nivel={imprescindible ? item.nivel : null}
      />
      <p className={`estado-item estado-item-${item.estado}`}>
        <span aria-hidden="true">{estado.icono} </span>
        {palabraEstado(item, rol)}
      </p>
      {nueva && <p>Zona nueva: {nueva.nombre}.</p>}
      {item.nota && <p>Nota para el huésped: {item.nota}.</p>}

      {sinResolver && (
        <>
          {item.instruccion ? (
            <p>{item.instruccion}</p>
          ) : (
            item.esperado.texto && <p>Su sitio: {item.esperado.texto}.</p>
          )}
          <div className="acciones">
            <button
              type="button"
              onClick={() =>
                onConfirmar({ objeto_id: item.objeto_id, tipo: "hecho" })
              }
            >
              <span aria-hidden="true">👍</span> Hecho
              {deQuien}
            </button>
            <button
              type="button"
              className="boton-secundario"
              aria-expanded={justificando}
              aria-controls={idPanel}
              onClick={() => setJustificando((abierto) => !abierto)}
            >
              <span aria-hidden="true">📝</span> Cambio justificado
              {deQuien}
              <span aria-hidden="true">{justificando ? " ▾" : " ▸"}</span>
            </button>
          </div>
          <div id={idPanel} hidden={!justificando}>
            {justificando && (
              <PanelJustificar
                item={item}
                zonas={zonas}
                rol={rol}
                onElegir={(motivo, nuevaZonaId) =>
                  onConfirmar({
                    objeto_id: item.objeto_id,
                    tipo: "justificado",
                    motivo,
                    nueva_zona_id: nuevaZonaId,
                  })
                }
              />
            )}
          </div>
        </>
      )}

      {deMantenimiento && (
        <>
          <div className="acciones">
            <button
              type="button"
              className="boton-secundario"
              onClick={() => onConfirmar(cuerpoSustituido(item))}
            >
              <span aria-hidden="true">{SUSTITUIDO.icono}</span>{" "}
              {SUSTITUIDO.texto}
              {deQuien}
            </button>
            <button
              type="button"
              className="boton-secundario"
              aria-expanded={retirando}
              aria-controls={idRetirar}
              onClick={() => setRetirando((abierto) => !abierto)}
            >
              <span aria-hidden="true">{NO_DISPONIBLE.icono}</span>{" "}
              {NO_DISPONIBLE.texto}
              {deQuien}
              <span aria-hidden="true">{retirando ? " ▾" : " ▸"}</span>
            </button>
          </div>
          <div id={idRetirar} hidden={!retirando}>
            {retirando && (
              <form
                className="nota-no-disponible"
                onSubmit={(evento) => {
                  evento.preventDefault();
                  onConfirmar(cuerpoNoDisponible(item, nota));
                }}
              >
                <label htmlFor={`${idRetirar}-nota`}>
                  Nota para el huésped (opcional)
                </label>
                <input
                  id={`${idRetirar}-nota`}
                  type="text"
                  value={nota}
                  maxLength={LARGO_NOTA}
                  autoComplete="off"
                  aria-describedby={`${idRetirar}-ayuda`}
                  onChange={(evento) => setNota(evento.target.value)}
                />
                <p id={`${idRetirar}-ayuda`}>
                  Por ejemplo: «vuelve mañana». El huésped la oirá en el aviso:
                  no pongas nombres. {LARGO_NOTA} caracteres como mucho.
                </p>
                <button type="submit">
                  Marcar como no disponible
                  {deQuien}
                </button>
              </form>
            )}
          </div>
        </>
      )}

      {fallo && (
        <p className="mensaje error-campo">
          <span aria-hidden="true">⚠️ </span>
          {fallo}
        </p>
      )}
    </li>
  );
}

interface PropsPanel {
  item: ItemChecklist;
  zonas: Zona[];
  rol: Intervencion["rol"];
  onElegir: (motivo: Motivo, nuevaZonaId: string | null) => void;
}

/**
 * Los cinco motivos. Los que no llevan zona se mandan al tocarlos; los que la
 * llevan abren debajo las zonas, y se mandan al tocar una. Sin botón de
 * guardar: dos o tres toques en total. Mantenimiento ve tres: los otros dos
 * son sus botones (SPEC-022).
 */
function PanelJustificar({ item, zonas, rol, onElegir }: PropsPanel) {
  const [conZona, setConZona] = useState<Motivo | null>(null);
  const base = useId();
  const destinos = zonasNuevas(item, zonas);

  return (
    <fieldset className="grupo-opciones">
      <legend>Motivo del cambio</legend>
      <ul className="opciones">
        {motivosDe(rol).map((datos) => {
          if (datos.zona === "no") {
            return (
              <li key={datos.motivo}>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => onElegir(datos.motivo, null)}
                >
                  <span aria-hidden="true">{datos.icono}</span> {datos.texto}
                </button>
              </li>
            );
          }
          const abierto = conZona === datos.motivo;
          const idZonas = `${base}-${datos.motivo}`;
          return (
            <li key={datos.motivo}>
              <button
                type="button"
                className="boton-secundario"
                aria-expanded={abierto}
                aria-controls={idZonas}
                onClick={() => {
                  setConZona(abierto ? null : datos.motivo);
                  if (!abierto) anunciar(`${datos.texto}: elige la zona.`);
                }}
              >
                <span aria-hidden="true">{datos.icono}</span> {datos.texto}
                <span aria-hidden="true">{abierto ? " ▾" : " ▸"}</span>
              </button>
              <div id={idZonas} hidden={!abierto}>
                {abierto && (
                  <fieldset className="grupo-opciones">
                    <legend>
                      {datos.zona === "si"
                        ? "¿En qué zona está ahora?"
                        : "¿Está en otra zona?"}
                    </legend>
                    <ul className="opciones">
                      {datos.zona === "opcional" && (
                        <li>
                          <button
                            type="button"
                            onClick={() => onElegir(datos.motivo, null)}
                          >
                            Sin zona nueva
                          </button>
                        </li>
                      )}
                      {destinos.map((zona) => (
                        <li key={zona.id}>
                          <button
                            type="button"
                            onClick={() => onElegir(datos.motivo, zona.id)}
                          >
                            {capitalizar(zona.nombre)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** El color de cada estado de una zona de paso: los mismos del checklist. */
const CLASE_PASO: Record<PasoChecklist["estado"], string> = {
  pendiente: "estado-item-pendiente",
  despejado: "estado-item-ok",
  obstaculo: "estado-item-movido",
};

interface PropsPaso {
  id: string;
  paso: PasoChecklist;
  habitacion: Habitacion;
  fallo: string | null;
  onDespejar: () => void;
  onFoto: (obstaculos: ClaseObstaculo[]) => Promise<void>;
}

/**
 * Una zona de paso con su estado y, mientras no esté despejada, sus botones:
 * revisarla con foto (SPEC-021) o darla por despejada a mano (SPEC-012).
 */
function PasoCierre({
  id,
  paso,
  habitacion,
  fallo,
  onDespejar,
  onFoto,
}: PropsPaso) {
  return (
    <li id={id} tabIndex={-1}>
      <span className="objeto-nombre">{nombrePaso(paso)}</span>
      <p className={`estado-item ${CLASE_PASO[paso.estado]}`}>
        <span aria-hidden="true">{ESTADO_PASO[paso.estado].icono} </span>
        {palabraPaso(paso)}
      </p>
      {/* La frase es del servidor: qué hay y qué hacer. */}
      {paso.instruccion && <p>{paso.instruccion}</p>}
      {pasoSinDespejar(paso) && (
        <FotoPaso habitacion={habitacion} paso={paso} onResultado={onFoto} />
      )}
      {pasoSinDespejar(paso) && (
        <div className="acciones">
          <button type="button" onClick={onDespejar}>
            <span aria-hidden="true">🚶</span> Despejado
            <span className="solo-lector">: {paso.nombre}</span>
          </button>
        </div>
      )}
      {fallo && (
        <p className="mensaje error-campo">
          <span aria-hidden="true">⚠️ </span>
          {fallo}
        </p>
      )}
    </li>
  );
}

/** Lo que se ve al cerrar: el aviso que ha recibido el huésped, literal. */
function Cerrada({
  habitacion,
  cerrada,
}: {
  habitacion: Habitacion;
  cerrada: Resultado;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);

  // La pantalla cambia entera sin cambiar de ruta: el foco va a su título.
  useEffect(() => {
    titulo.current?.focus();
  }, []);

  return (
    <section>
      <h2 ref={titulo} tabIndex={-1}>
        <span aria-hidden="true">✅ </span>
        {AVISO_ENVIADO}
      </h2>
      <blockquote className="aviso-huesped">
        <p>{cerrada.aviso.texto}</p>
      </blockquote>
      <p>La habitación {habitacion.id} está cerrada.</p>
      {cerrada.sinFotos ? (
        <p>En este móvil no queda ninguna foto de esta intervención.</p>
      ) : (
        <p className="mensaje error-campo">
          <span aria-hidden="true">⚠️ </span>
          No se han podido borrar las fotos de este móvil. Recarga esta página
          para volver a intentarlo.
        </p>
      )}
      <div className="acciones">
        <Link className="boton" to={`/personal/habitacion/${habitacion.id}`}>
          Volver a la ficha
        </Link>
      </div>
    </section>
  );
}
