// <PasoZona>: escanear la zona, hacer la foto, analizarla y aceptar lo visto
// (SPEC-010). Lo reutiliza la captura de salida (SPEC-011).
//
// Con guantes son tres toques: «Abrir lector QR», «Hacer foto» y «Aceptar».
// Si falla el QR, la zona se elige de la lista; si falla el detector o la
// cámara, los objetos se añaden a mano. La foto no sale del móvil: quien usa
// el paso recibe las detecciones y una miniatura para guardarla en local.

import { useEffect, useRef, useState, type Ref } from "react";

import type { ClaseObjeto, Habitacion, Zona } from "../contrato/tipos";
import { detectar, ErrorDetector } from "../deteccion";
import { LectorQR } from "../qr/LectorQR";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anunciar } from "../voz/anunciar";
import {
  anadirManual,
  ARTICULO_OBJETO,
  capitalizar,
  CASILLAS,
  CLASES_OBJETO,
  fraseResultado,
  NOMBRE_OBJETO,
  quitar,
  soloObjetos,
  textoDeteccion,
  validarEtiqueta,
  type Casilla,
  type DeteccionObjeto,
} from "./captura";
import "./personal.css";
import { ICONO_CLASE, NOMBRE_CLASE } from "./clases";
import { crearMiniatura } from "./miniaturas";

export interface Props {
  habitacion: Habitacion;
  /** Las zonas que se pueden capturar: las de la intervención. */
  zonas: readonly string[];
  /** Las que ya están capturadas, para decirlo en la lista. */
  capturadas?: readonly string[];
  /** Entrega lo aceptado. Si lanza un error, se enseña y no se pierde nada. */
  onAceptar: (
    zona: Zona,
    detecciones: DeteccionObjeto[],
    miniatura: Blob | null,
  ) => Promise<void>;
  /**
   * Para cuando el paso aparece al pulsar un botón que desaparece («Repetir
   * una zona»): el foco entra en su título en vez de perderse (SPEC-015).
   */
  focoAlEntrar?: boolean;
}

type Paso =
  | { tipo: "zona" }
  | { tipo: "foto"; zona: Zona }
  | {
      tipo: "revisar";
      zona: Zona;
      lista: DeteccionObjeto[];
      miniatura: Blob | null;
      /** Dirección local (blob:) de la miniatura, para enseñarla. */
      previa: string | null;
      analizando: boolean;
      fallo: string | null;
    };

/** «de la mesilla derecha», «del escritorio». */
function deLa(zona: Zona): string {
  return zona.articulo === "el" ? `del ${zona.nombre}` : `de la ${zona.nombre}`;
}

function mensajeDeError(error: unknown): string {
  if (error instanceof Error && "detail" in error) {
    return String((error as { detail: unknown }).detail);
  }
  return error instanceof Error
    ? error.message
    : "No se ha podido guardar. Vuelve a intentarlo.";
}

export function PasoZona({
  habitacion,
  zonas,
  capturadas = [],
  onAceptar,
  focoAlEntrar = false,
}: Props) {
  const [paso, setPaso] = useState<Paso>({ tipo: "zona" });
  const [errorEtiqueta, setErrorEtiqueta] = useState<string | null>(null);
  const [anadiendo, setAnadiendo] = useState<null | {
    clase: ClaseObjeto | null;
  }>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const titulo = useRef<HTMLHeadingElement>(null);
  const tituloAnadir = useRef<HTMLHeadingElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const analisis = useRef(0);
  const montado = useRef(false);
  // Solo cuenta cómo se montó: si cambia después, el foco no se mueve.
  const entrarConFoco = useRef(focoAlEntrar);

  const zonasPosibles = habitacion.zonas.filter((z) => zonas.includes(z.id));
  const revisando = paso.tipo === "revisar" ? paso.zona.id : null;

  // Al cambiar de paso, el foco va a su título. Al montar, no: allí manda el
  // <h1>, salvo que se pida con `focoAlEntrar`.
  useEffect(() => {
    if (montado.current || entrarConFoco.current) titulo.current?.focus();
    montado.current = true;
  }, [paso.tipo, revisando]);

  useEffect(() => {
    if (anadiendo) tituloAnadir.current?.focus();
  }, [anadiendo]);

  // La dirección de la vista previa se libera al cambiar de miniatura y al salir.
  const previa = paso.tipo === "revisar" ? paso.previa : null;
  useEffect(() => {
    if (!previa) return;
    return () => URL.revokeObjectURL(previa);
  }, [previa]);

  function irA(siguiente: Paso) {
    analisis.current += 1;
    setAnadiendo(null);
    setErrorEnvio(null);
    setErrorEtiqueta(null);
    setPaso(siguiente);
  }

  function elegirZona(zona: Zona) {
    irA({ tipo: "foto", zona });
  }

  function etiquetaLeida(etiqueta: EtiquetaQR) {
    const resultado = validarEtiqueta(etiqueta, habitacion, zonas);
    if (!resultado.valida) {
      setErrorEtiqueta(resultado.motivo);
      anunciar(resultado.motivo);
      return;
    }
    elegirZona(resultado.zona);
  }

  function describirEtiqueta(etiqueta: EtiquetaQR): string {
    if (etiqueta.habitacion !== habitacion.id) {
      return `Habitación ${etiqueta.habitacion}`;
    }
    if (etiqueta.tipo === "puerta") return "Puerta";
    if (etiqueta.tipo === "paso") {
      const p = habitacion.pasos.find((x) => x.id === etiqueta.id);
      return `Zona de paso ${p?.nombre ?? etiqueta.id}`;
    }
    const z = habitacion.zonas.find((x) => x.id === etiqueta.id);
    return capitalizar(z?.nombre ?? etiqueta.id.replaceAll("-", " "));
  }

  async function analizarFoto(zona: Zona, foto: File) {
    const id = ++analisis.current;
    setAnadiendo(null);
    setErrorEnvio(null);
    setPaso({
      tipo: "revisar",
      zona,
      lista: [],
      miniatura: null,
      previa: null,
      analizando: true,
      fallo: null,
    });
    const [mini, visto] = await Promise.allSettled([
      crearMiniatura(foto),
      detectar(foto),
    ]);
    if (id !== analisis.current) return;
    const lista = visto.status === "fulfilled" ? soloObjetos(visto.value) : [];
    const fallo =
      visto.status === "rejected"
        ? `${visto.reason instanceof ErrorDetector ? visto.reason.message : "No se ha podido analizar la foto."} Añade los objetos a mano o repite la foto.`
        : null;
    const nueva = mini.status === "fulfilled" ? mini.value : null;
    setPaso({
      tipo: "revisar",
      zona,
      lista,
      miniatura: nueva,
      previa: nueva ? URL.createObjectURL(nueva) : null,
      analizando: false,
      fallo,
    });
    if (fallo) {
      anunciar(fallo);
    } else {
      anunciar(
        lista.length
          ? fraseResultado(zona, lista)
          : `${capitalizar(zona.nombre)}: no veo objetos en esta zona. ¿Es correcto?`,
      );
    }
  }

  function hacerFoto() {
    archivo.current?.click();
  }

  async function aceptar() {
    if (paso.tipo !== "revisar") return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      await onAceptar(paso.zona, paso.lista, paso.miniatura);
      setEnviando(false);
      irA({ tipo: "zona" });
    } catch (error) {
      setEnviando(false);
      const texto = `${mensajeDeError(error)} Lo que has revisado sigue aquí: vuelve a pulsar «Aceptar».`;
      setErrorEnvio(texto);
      anunciar(texto);
    }
  }

  function anadir(clase: ClaseObjeto, casilla: Casilla) {
    if (paso.tipo !== "revisar") return;
    setPaso({ ...paso, lista: anadirManual(paso.lista, clase, casilla) });
    setAnadiendo(null);
    anunciar(`Añadido: ${NOMBRE_OBJETO[clase]}, ${casilla.texto}.`);
    titulo.current?.focus();
  }

  function quitarObjeto(clase: ClaseObjeto) {
    if (paso.tipo !== "revisar") return;
    setPaso({ ...paso, lista: quitar(paso.lista, clase) });
    anunciar(`Quitado: ${NOMBRE_OBJETO[clase]}.`);
    titulo.current?.focus();
  }

  const zonaActual = paso.tipo === "zona" ? null : paso.zona;

  return (
    <section className="paso-zona">
      {/* La cámara del sistema: lo más fiable en iPhone y Android. */}
      <input
        ref={archivo}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        tabIndex={-1}
        onChange={(evento) => {
          const foto = evento.target.files?.[0];
          evento.target.value = "";
          if (foto && zonaActual) void analizarFoto(zonaActual, foto);
        }}
      />

      {paso.tipo === "zona" && (
        <>
          <h2 ref={titulo} tabIndex={-1}>
            Escanea la etiqueta de la zona
          </h2>
          <LectorQR onLeida={etiquetaLeida} describir={describirEtiqueta} />
          {errorEtiqueta && (
            <p className="mensaje error-campo">
              <span aria-hidden="true">⚠️ </span>
              {errorEtiqueta}
            </p>
          )}
          <h3>O elige la zona</h3>
          <ul className="lista-botones">
            {zonasPosibles.map((zona) => (
              <li key={zona.id}>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => elegirZona(zona)}
                >
                  {capitalizar(zona.nombre)}
                  {capturadas.includes(zona.id) && (
                    <span className="etiqueta-estado">
                      {" "}
                      · capturada, repetir
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {paso.tipo === "foto" && (
        <>
          <h2 ref={titulo} tabIndex={-1}>
            Foto {deLa(paso.zona)}
          </h2>
          <p>Hazla de frente, con toda la superficie dentro de la foto.</p>
          <div className="acciones">
            <button type="button" onClick={hacerFoto}>
              <span aria-hidden="true">📷</span> Hacer foto
            </button>
            <button
              type="button"
              className="boton-secundario"
              onClick={() =>
                irA({
                  tipo: "revisar",
                  zona: paso.zona,
                  lista: [],
                  miniatura: null,
                  previa: null,
                  analizando: false,
                  fallo: null,
                })
              }
            >
              Sin foto: añadir a mano
            </button>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => irA({ tipo: "zona" })}
            >
              Cambiar de zona
            </button>
          </div>
        </>
      )}

      {paso.tipo === "revisar" && (
        <>
          <h2 ref={titulo} tabIndex={-1}>
            Lo que hay en {paso.zona.articulo} {paso.zona.nombre}
          </h2>
          {previa && (
            <img
              className="miniatura"
              src={previa}
              alt={`Foto ${deLa(paso.zona)}`}
            />
          )}

          {paso.analizando ? (
            <p>Analizando la foto…</p>
          ) : (
            <>
              {paso.fallo && (
                <p className="mensaje mensaje-aviso">
                  <span aria-hidden="true">⚠️ </span>
                  {paso.fallo}
                </p>
              )}
              {paso.lista.length > 0 ? (
                <ul className="lista-detecciones">
                  {paso.lista.map((d) => (
                    <li key={d.clase}>
                      <span className="objeto">
                        <span className="objeto-icono" aria-hidden="true">
                          {ICONO_CLASE[d.clase]}
                        </span>
                        {textoDeteccion(d)}
                      </span>
                      <button
                        type="button"
                        className="boton-secundario"
                        aria-label={`Quitar ${NOMBRE_OBJETO[d.clase]}`}
                        onClick={() => quitarObjeto(d.clase)}
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mensaje">
                  <strong>No veo objetos en esta zona. ¿Es correcto?</strong>
                </p>
              )}

              {anadiendo ? (
                <AnadirObjeto
                  tituloRef={tituloAnadir}
                  clase={anadiendo.clase}
                  onClase={(clase) => setAnadiendo({ clase })}
                  onCasilla={(clase, casilla) => anadir(clase, casilla)}
                  onCancelar={() => {
                    setAnadiendo(null);
                    titulo.current?.focus();
                  }}
                />
              ) : (
                <div className="acciones">
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={() => void aceptar()}
                  >
                    <span aria-hidden="true">✔️</span>{" "}
                    {enviando
                      ? "Guardando…"
                      : paso.lista.length
                        ? "Aceptar"
                        : "Sí, es correcto"}
                  </button>
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={() => setAnadiendo({ clase: null })}
                  >
                    <span aria-hidden="true">➕</span> Añadir objeto
                  </button>
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={hacerFoto}
                  >
                    <span aria-hidden="true">📷</span>{" "}
                    {paso.miniatura ? "Repetir foto" : "Hacer foto"}
                  </button>
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={() => irA({ tipo: "zona" })}
                  >
                    Cambiar de zona
                  </button>
                </div>
              )}
              {errorEnvio && (
                <p className="mensaje error-campo">
                  <span aria-hidden="true">⚠️ </span>
                  {errorEnvio}
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

interface PropsAnadir {
  tituloRef: Ref<HTMLHeadingElement>;
  clase: ClaseObjeto | null;
  onClase: (clase: ClaseObjeto) => void;
  onCasilla: (clase: ClaseObjeto, casilla: Casilla) => void;
  onCancelar: () => void;
}

/** «Añadir objeto»: primero qué es y después dónde, en nueve botones con su nombre. */
function AnadirObjeto({
  tituloRef,
  clase,
  onClase,
  onCasilla,
  onCancelar,
}: PropsAnadir) {
  return (
    <div className="anadir-objeto">
      {clase === null ? (
        <>
          <h3 ref={tituloRef} tabIndex={-1}>
            ¿Qué objeto añades?
          </h3>
          <ul className="lista-botones">
            {CLASES_OBJETO.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => onClase(c)}
                >
                  <span aria-hidden="true">{ICONO_CLASE[c]}</span>
                  {NOMBRE_CLASE[c]}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h3 ref={tituloRef} tabIndex={-1}>
            ¿Dónde está {ARTICULO_OBJETO[clase]} {NOMBRE_OBJETO[clase]}?
          </h3>
          <p>Arriba, lo del fondo de la zona; abajo, lo más cerca de ti.</p>
          <ul className="rejilla-casillas">
            {CASILLAS.map((casilla) => (
              <li key={casilla.texto}>
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={() => onCasilla(clase, casilla)}
                >
                  {capitalizar(casilla.texto)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="boton-secundario" onClick={onCancelar}>
        Cancelar
      </button>
    </div>
  );
}
