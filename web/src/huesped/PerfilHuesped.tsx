import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, Navigate } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import {
  RUTA_INICIO_HUESPED,
  RUTA_VINCULAR,
  useEstanciaVinculada,
} from "../comun/estanciaVinculada";
import type {
  ClaseObjeto,
  Habitacion,
  ObjetoEstancia,
  ObjetoPerfil,
  Perfil,
} from "../contrato/tipos";
import { ARTICULO_OBJETO, NOMBRE_OBJETO } from "../personal/captura";
import { NOMBRE_CLASE } from "../personal/clases";
import { decir } from "../voz/decir";
import { guardarAlias, leerAlias, type Alias } from "./alias";
import {
  alternar,
  anadirObjeto,
  cambiarObjeto,
  claveDePosicion,
  clasesQueFaltan,
  NIVELES,
  origenDe,
  POSICION_AL_ELEGIR_ZONA,
  POSICIONES,
  posicionDeClave,
  quitarObjeto,
  resumen,
  type CambioObjeto,
} from "./perfil";
import "./huesped.css";
import "./perfil.css";

const FRASE_SIN_CARGAR =
  "No se ha podido cargar tu perfil. Comprueba la conexión y pulsa «Volver a intentarlo».";
const FRASE_SIN_GUARDAR =
  "No se ha podido guardar. Lo que has elegido sigue aquí: comprueba la conexión y pulsa «Volver a intentarlo».";

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** «la botella»: para el anuncio de añadir y quitar, sin concordar el participio. */
function conArticulo(clase: ClaseObjeto): string {
  return `${ARTICULO_OBJETO[clase]} ${NOMBRE_OBJETO[clase]}`;
}

/** `/huesped/perfil`: el perfil desde casa (SPEC-019). */
export function PerfilHuesped() {
  const estancia = useEstanciaVinculada();
  if (!estancia) return <Navigate to={RUTA_VINCULAR} replace />;
  return (
    <Pantalla titulo="Tu perfil">
      <p>
        Elige qué objetos te importan y dónde los quieres. Es opcional: lo que
        dejes en la habitación manda. Cada cambio se guarda solo.
      </p>
      <CargarPerfil
        key={estancia.id}
        estanciaId={estancia.id}
        habitacionId={estancia.habitacion_id}
      />
    </Pantalla>
  );
}

type Carga =
  | { estado: "cargando" }
  | { estado: "fallo" }
  | {
      estado: "lista";
      perfil: Perfil;
      habitacion: Habitacion;
      objetos: ObjetoEstancia[];
    };

function CargarPerfil({
  estanciaId,
  habitacionId,
}: {
  estanciaId: string;
  habitacionId: string;
}) {
  const [carga, setCarga] = useState<Carga>({ estado: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    Promise.all([
      api.perfil(estanciaId),
      api.habitacion(habitacionId),
      api.estado(estanciaId),
    ]).then(
      ([perfil, habitacion, estado]) => {
        if (vigente)
          setCarga({
            estado: "lista",
            perfil,
            habitacion,
            objetos: estado.objetos,
          });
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
  }, [estanciaId, habitacionId, intento]);

  if (carga.estado === "cargando") return <p>Cargando tu perfil…</p>;
  if (carga.estado === "fallo") {
    return (
      <>
        <p className="error-campo">{FRASE_SIN_CARGAR}</p>
        <div className="acciones">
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
  return (
    <EditarPerfil
      estanciaId={estanciaId}
      inicial={carga.perfil}
      habitacion={carga.habitacion}
      objetosEstancia={carga.objetos}
    />
  );
}

type Guardado =
  | { estado: "nada" }
  | { estado: "guardado" }
  | { estado: "fallo"; texto: string };

/**
 * Guarda el perfil en la API, uno detrás de otro: si llega un cambio mientras
 * se guarda el anterior, se guarda después solo el último.
 */
function useGuardarPerfil(estanciaId: string) {
  const [guardado, setGuardado] = useState<Guardado>({ estado: "nada" });
  const enCurso = useRef(false);
  const pendiente = useRef<{ perfil: Perfil; frase: string } | null>(null);

  const vaciar = useCallback(async () => {
    enCurso.current = true;
    while (pendiente.current) {
      const { perfil, frase } = pendiente.current;
      pendiente.current = null;
      try {
        await api.guardarPerfil(estanciaId, perfil);
        if (pendiente.current) continue;
        setGuardado({ estado: "guardado" });
        decir(frase ? `${frase} Guardado.` : "Guardado.");
      } catch (e) {
        if (pendiente.current) continue;
        const texto =
          e instanceof FalloApi && e.estado !== 0 && e.estado < 500
            ? e.detail
            : FRASE_SIN_GUARDAR;
        setGuardado({ estado: "fallo", texto });
        decir(texto, { urgente: true });
      }
    }
    enCurso.current = false;
  }, [estanciaId]);

  const guardar = useCallback(
    (perfil: Perfil, frase = "") => {
      pendiente.current = { perfil, frase };
      if (!enCurso.current) void vaciar();
    },
    [vaciar],
  );

  return { guardado, guardar };
}

function EditarPerfil({
  estanciaId,
  inicial,
  habitacion,
  objetosEstancia,
}: {
  estanciaId: string;
  inicial: Perfil;
  habitacion: Habitacion;
  objetosEstancia: ObjetoEstancia[];
}) {
  const id = useId();
  const idError = `${id}-error`;
  const [perfil, setPerfil] = useState(inicial);
  const [alias, setAlias] = useState<Alias>(leerAlias);
  /** El control del último cambio: el error de guardado va unido a él. */
  const [ultimoCampo, setUltimoCampo] = useState<string | null>(null);
  /** Tras añadir o quitar, el id a enfocar cuando se pinte el cambio. */
  const enfocar = useRef<string | null>(null);
  const { guardado, guardar } = useGuardarPerfil(estanciaId);

  useEffect(() => {
    if (enfocar.current === null) return;
    document.getElementById(enfocar.current)?.focus();
    enfocar.current = null;
  });

  function cambiar(nuevo: Perfil, campo: string, frase = "") {
    setPerfil(nuevo);
    setUltimoCampo(campo);
    guardar(nuevo, frase);
  }

  const describe = (campo: string, ...otros: string[]) =>
    [...otros, guardado.estado === "fallo" && ultimoCampo === campo && idError]
      .filter(Boolean)
      .join(" ") || undefined;

  const idObjeto = (clase: ClaseObjeto) => `${id}-objeto-${clase}`;
  const idTusObjetos = `${id}-tus-objetos`;
  const faltan = clasesQueFaltan(perfil);
  const cuentas = resumen(perfil);
  const nombreZona = new Map(
    habitacion.zonas.map((z) => [z.id, capitalizar(z.nombre)]),
  );

  return (
    <>
      <div className="estado-guardado">
        {guardado.estado === "guardado" && (
          <p>
            <span aria-hidden="true">✓ </span>Guardado.
          </p>
        )}
        {guardado.estado === "fallo" && (
          <>
            <p id={idError} className="error-campo">
              <span aria-hidden="true">⚠ </span>
              {guardado.texto}
            </p>
            <button
              type="button"
              onClick={() => guardar(perfil)}
              className="boton-secundario"
            >
              Volver a intentarlo
            </button>
          </>
        )}
      </div>

      <section aria-labelledby={idTusObjetos} className="seccion-perfil">
        <h2 id={idTusObjetos} tabIndex={-1}>
          Tus objetos
        </h2>
        {perfil.objetos.length === 0 && (
          <p>Todavía no has añadido ningún objeto.</p>
        )}
        <ul className="objetos-perfil">
          {perfil.objetos.map((objeto) => (
            <li key={objeto.clase}>
              <ObjetoDelPerfil
                objeto={objeto}
                idBase={idObjeto(objeto.clase)}
                habitacion={habitacion}
                alias={alias[objeto.clase] ?? ""}
                describe={describe}
                onCambio={(cambio, campo) =>
                  cambiar(cambiarObjeto(perfil, objeto.clase, cambio), campo)
                }
                onAlias={(texto) => {
                  guardarAlias(objeto.clase, texto);
                  setAlias((antes) => ({ ...antes, [objeto.clase]: texto }));
                }}
                onQuitar={() => {
                  cambiar(
                    quitarObjeto(perfil, objeto.clase),
                    idTusObjetos,
                    `Has quitado ${conArticulo(objeto.clase)}.`,
                  );
                  enfocar.current = idTusObjetos;
                }}
              />
            </li>
          ))}
        </ul>

        {faltan.length > 0 && (
          <>
            <h3>Añadir un objeto</h3>
            <ul className="anadir-objetos">
              {faltan.map((clase) => (
                <li key={clase}>
                  <button
                    type="button"
                    className="boton-secundario"
                    id={`${id}-anadir-${clase}`}
                    aria-describedby={describe(`${id}-anadir-${clase}`)}
                    onClick={() => {
                      cambiar(
                        anadirObjeto(
                          perfil,
                          clase,
                          origenDe(clase, objetosEstancia),
                        ),
                        `${idObjeto(clase)}-titulo`,
                        `Has añadido ${conArticulo(clase)}.`,
                      );
                      enfocar.current = `${idObjeto(clase)}-titulo`;
                    }}
                  >
                    Añadir {NOMBRE_OBJETO[clase]}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby={`${id}-pasos`} className="seccion-perfil">
        <h2 id={`${id}-pasos`}>Caminos despejados</h2>
        <fieldset className="eleccion">
          <legend>Zonas de paso que deben quedar libres</legend>
          {habitacion.pasos.map((paso) => {
            const idCampo = `${id}-paso-${paso.id}`;
            return (
              <div className="opcion" key={paso.id}>
                <input
                  type="checkbox"
                  id={idCampo}
                  checked={perfil.pasos_despejados.includes(paso.id)}
                  aria-describedby={describe(idCampo)}
                  onChange={(e) =>
                    cambiar(
                      {
                        ...perfil,
                        pasos_despejados: alternar(
                          perfil.pasos_despejados,
                          paso.id,
                          e.target.checked,
                        ),
                      },
                      idCampo,
                    )
                  }
                />
                <label htmlFor={idCampo}>{capitalizar(paso.nombre)}</label>
              </div>
            );
          })}
        </fieldset>
      </section>

      <section
        aria-labelledby={`${id}-preferencias`}
        className="seccion-perfil"
      >
        <h2 id={`${id}-preferencias`}>Preferencias para la limpieza</h2>
        <div className="opcion opcion-suelta">
          <input
            type="checkbox"
            id={`${id}-avisar`}
            checked={perfil.preferencias.avisar_antes}
            aria-describedby={describe(`${id}-avisar`)}
            onChange={(e) =>
              cambiar(
                {
                  ...perfil,
                  preferencias: {
                    ...perfil.preferencias,
                    avisar_antes: e.target.checked,
                  },
                },
                `${id}-avisar`,
              )
            }
          />
          <label htmlFor={`${id}-avisar`}>Avisar antes de limpiar</label>
        </div>
        <fieldset className="eleccion">
          <legend>Zonas que no se tocan</legend>
          {habitacion.zonas.map((zona) => {
            const idCampo = `${id}-no-tocar-${zona.id}`;
            return (
              <div className="opcion" key={zona.id}>
                <input
                  type="checkbox"
                  id={idCampo}
                  checked={perfil.preferencias.no_tocar.includes(zona.id)}
                  aria-describedby={describe(idCampo)}
                  onChange={(e) =>
                    cambiar(
                      {
                        ...perfil,
                        preferencias: {
                          ...perfil.preferencias,
                          no_tocar: alternar(
                            perfil.preferencias.no_tocar,
                            zona.id,
                            e.target.checked,
                          ),
                        },
                      },
                      idCampo,
                    )
                  }
                />
                <label htmlFor={idCampo}>{nombreZona.get(zona.id)}</label>
              </div>
            );
          })}
        </fieldset>
      </section>

      <section
        aria-labelledby={`${id}-resumen`}
        className="seccion-perfil resumen-perfil"
      >
        <h2 id={`${id}-resumen`}>Lo que recibe el hotel</h2>
        <dl>
          <div>
            <dt>Objetos</dt>
            <dd>{cuentas.objetos}</dd>
          </div>
          <div>
            <dt>Imprescindibles</dt>
            <dd>{cuentas.imprescindibles}</dd>
          </div>
          <div>
            <dt>Zonas de paso despejadas</dt>
            <dd>{cuentas.pasos_despejados}</dd>
          </div>
          <div>
            <dt>Avisar antes de limpiar</dt>
            <dd>{cuentas.avisar_antes ? "Sí" : "No"}</dd>
          </div>
          <div>
            <dt>Zonas que no se tocan</dt>
            <dd>
              {cuentas.no_tocar === 0
                ? "Ninguna"
                : perfil.preferencias.no_tocar
                    .map((z) => nombreZona.get(z) ?? z)
                    .join(", ")}
            </dd>
          </div>
        </dl>
        <p className="ayuda">
          El hotel ve el nombre de cada objeto, no el tuyo: los nombres que les
          das se quedan en este móvil.
        </p>
      </section>

      <div className="acciones">
        <Link className="boton boton-secundario" to={RUTA_INICIO_HUESPED}>
          Volver al inicio
        </Link>
      </div>
    </>
  );
}

function ObjetoDelPerfil({
  objeto,
  idBase,
  habitacion,
  alias,
  describe,
  onCambio,
  onAlias,
  onQuitar,
}: {
  objeto: ObjetoPerfil;
  idBase: string;
  habitacion: Habitacion;
  alias: string;
  describe: (campo: string, ...otros: string[]) => string | undefined;
  onCambio: (cambio: CambioObjeto, campo: string) => void;
  onAlias: (texto: string) => void;
  onQuitar: () => void;
}) {
  const nombre = NOMBRE_CLASE[objeto.clase];
  const idTitulo = `${idBase}-titulo`;
  const idZona = `${idBase}-zona`;
  const idPosicion = `${idBase}-posicion`;
  const idAlias = `${idBase}-alias`;
  const idAyudaAlias = `${idBase}-alias-ayuda`;
  const idNoche = `${idBase}-noche`;

  return (
    <article className="objeto-perfil" aria-labelledby={idTitulo}>
      <h3 id={idTitulo} tabIndex={-1}>
        {nombre}
        {alias.trim() && <span className="alias"> · {alias}</span>}
      </h3>

      <fieldset className="eleccion">
        <legend>Importancia</legend>
        {NIVELES.map((nivel) => {
          const idNivel = `${idBase}-nivel-${nivel.valor}`;
          return (
            <div className="opcion" key={nivel.valor}>
              <input
                type="radio"
                id={idNivel}
                name={`${idBase}-nivel`}
                checked={objeto.nivel === nivel.valor}
                aria-describedby={describe(idNivel)}
                onChange={() =>
                  onCambio({ campo: "nivel", valor: nivel.valor }, idNivel)
                }
              />
              <label htmlFor={idNivel}>{nivel.nombre}</label>
            </div>
          );
        })}
      </fieldset>

      <div className="opcion opcion-suelta">
        <input
          type="checkbox"
          id={idNoche}
          checked={objeto.noche}
          aria-describedby={describe(idNoche)}
          onChange={(e) =>
            onCambio({ campo: "noche", valor: e.target.checked }, idNoche)
          }
        />
        <label htmlFor={idNoche}>Lo necesito de noche</label>
      </div>

      <div className="campo-perfil">
        <label htmlFor={idZona}>Dónde lo quieres</label>
        <select
          id={idZona}
          value={objeto.zona_id ?? ""}
          aria-describedby={describe(idZona)}
          onChange={(e) =>
            onCambio({ campo: "zona", valor: e.target.value || null }, idZona)
          }
        >
          <option value="">Donde lo deje</option>
          {habitacion.zonas.map((zona) => (
            <option key={zona.id} value={zona.id}>
              {capitalizar(zona.nombre)}
            </option>
          ))}
        </select>
      </div>

      {objeto.zona_id !== null && (
        <div className="campo-perfil">
          <label htmlFor={idPosicion}>En qué parte de la zona</label>
          <select
            id={idPosicion}
            value={claveDePosicion(objeto.posicion ?? POSICION_AL_ELEGIR_ZONA)}
            aria-describedby={describe(idPosicion)}
            onChange={(e) => {
              const posicion = posicionDeClave(e.target.value);
              if (posicion)
                onCambio({ campo: "posicion", valor: posicion }, idPosicion);
            }}
          >
            {POSICIONES.map((opcion) => (
              <option key={opcion.clave} value={opcion.clave}>
                {opcion.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="campo-perfil">
        <label htmlFor={idAlias}>Cómo lo llamas tú</label>
        <p id={idAyudaAlias} className="ayuda">
          Opcional. Se queda en este móvil: no se envía al hotel.
        </p>
        <input
          id={idAlias}
          type="text"
          autoComplete="off"
          value={alias}
          aria-describedby={idAyudaAlias}
          onChange={(e) => onAlias(e.target.value)}
        />
      </div>

      <button type="button" className="boton-secundario" onClick={onQuitar}>
        Quitar {NOMBRE_OBJETO[objeto.clase]}
      </button>
    </article>
  );
}
