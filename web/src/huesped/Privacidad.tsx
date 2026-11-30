import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import {
  RUTA_INICIO_HUESPED,
  desvincularConMensaje,
  guardarEstanciaVinculada,
  haAceptado,
  useEstanciaVinculada,
} from "../comun/estanciaVinculada";
import { Pantalla } from "../comun/Pantalla";
import { callar, decir } from "../voz/decir";
import { PreguntaVoz } from "../voz/PreguntaVoz";
import { usePreferenciaVoz } from "../voz/preferencia";
import "./huesped.css";
import { SECCIONES_PRIVACIDAD, trozosParaLeer } from "./textoPrivacidad";

const SIN_GUARDAR =
  "No se ha podido guardar tu elección. Comprueba la conexión y vuelve a intentarlo.";
const SIN_BORRAR =
  "No se han podido borrar tus datos. Comprueba la conexión y vuelve a intentarlo.";
const DATOS_BORRADOS = "Tus datos se han borrado.";
const NO_ACEPTADO =
  "No has aceptado, así que este móvil ya no está vinculado a tu estancia. Si cambias de idea, vuelve a escribir el código.";

const OPCIONES = {
  solo: {
    nombre: "Solo esta estancia",
    detalle: "Tus datos se borran al hacer el check-out.",
  },
  guardar: {
    nombre: "Guardar para próximas veces",
    detalle:
      "Siguen para tu próxima estancia. Puedes borrarlos cuando quieras.",
  },
} as const;
type Opcion = keyof typeof OPCIONES;

/** La frase de la API si respondió; si no hubo respuesta, `sinRespuesta`. */
function textoDeFallo(e: unknown, sinRespuesta: string): string {
  return e instanceof FalloApi && e.estado !== 0 ? e.detail : sinRespuesta;
}

/**
 * /huesped/privacidad (SPEC-013): qué se guarda, quién lo ve y cuánto tiempo;
 * el consentimiento con su elección, y el borrado de los datos.
 */
export function Privacidad() {
  const estancia = useEstanciaVinculada();
  const navegar = useNavigate();
  const aceptado = haAceptado(estancia);

  const [opcion, setOpcion] = useState<Opcion>(
    estancia?.consentimiento?.guardar_perfil ? "guardar" : "solo",
  );
  const [guardado, setGuardado] = useState<string | null>(null);
  const [errorEleccion, setErrorEleccion] = useState<string | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);
  const ocupado = useRef(false);

  const dialogo = useRef<HTMLDialogElement>(null);
  const botonBorrar = useRef<HTMLButtonElement>(null);
  const botonCancelar = useRef<HTMLButtonElement>(null);

  const idEleccion = useId();
  const idBorrar = useId();
  const idDialogoTitulo = useId();
  const idDialogoTexto = useId();
  const idOpcion = useId();

  const preferencia = usePreferenciaVoz();
  const botonEscuchar = useRef<HTMLButtonElement>(null);
  const lectura = useLectura();

  // La guardia no deja llegar aquí sin estancia; esto solo calma a TypeScript.
  if (!estancia) return null;
  const estanciaId = estancia.id;

  async function guardarEleccion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado.current) return;
    ocupado.current = true;
    setErrorEleccion(null);
    setGuardado(null);
    try {
      const actualizada = await api.consentimiento(estanciaId, {
        aceptado: true,
        guardar_perfil: opcion === "guardar",
      });
      guardarEstanciaVinculada(actualizada);
      const frase = `Elección guardada: ${OPCIONES[opcion].nombre}.`;
      lectura.olvidar();
      decir(frase);
      if (aceptado) setGuardado(frase);
      else
        navegar(
          actualizada.estado === "reservada"
            ? "/huesped/vincular"
            : RUTA_INICIO_HUESPED,
        );
    } catch (e) {
      const texto = textoDeFallo(e, SIN_GUARDAR);
      setErrorEleccion(texto);
      lectura.olvidar();
      decir(texto, { urgente: true });
    } finally {
      ocupado.current = false;
    }
  }

  async function noAcepto() {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      await api.consentimiento(estanciaId, {
        aceptado: false,
        guardar_perfil: false,
      });
    } catch {
      // Aunque no llegue al servidor, este móvil deja de estar vinculado.
    } finally {
      ocupado.current = false;
      desvincularConMensaje(NO_ACEPTADO);
    }
  }

  function abrirDialogo() {
    setErrorBorrar(null);
    dialogo.current?.showModal();
    // Lo seguro primero: el foco empieza en «Cancelar».
    botonCancelar.current?.focus();
  }

  function cerrarDialogo() {
    dialogo.current?.close();
  }

  function alCerrarDialogo() {
    if (botonBorrar.current?.isConnected) botonBorrar.current.focus();
  }

  async function confirmarBorrado() {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      await api.borrarDatos(estanciaId);
      // Al desvincular, la guardia lleva a vincular, que dice el mensaje.
      desvincularConMensaje(DATOS_BORRADOS);
    } catch (e) {
      // Con el diálogo abierto, lo de fuera es inerte y la región de anuncios
      // no se oye: el error se anuncia con role="alert" dentro del diálogo.
      setErrorBorrar(textoDeFallo(e, SIN_BORRAR));
    } finally {
      ocupado.current = false;
    }
  }

  return (
    <Pantalla titulo="Privacidad y tus datos">
      <p>
        Antes de nada, esto es lo que guardamos, quién lo ve y cuánto tiempo. Tú
        decides.
      </p>

      {preferencia === null && (
        // Sin responder, la voz de la app está apagada y «Escuchar» solo lo
        // oiría quien usa lector de pantalla. Al responder, el foco va a «Escuchar».
        <PreguntaVoz onRespondida={() => botonEscuchar.current?.focus()} />
      )}

      <div className="acciones">
        <button
          ref={botonEscuchar}
          type="button"
          className="boton-secundario"
          onClick={lectura.escuchar}
        >
          <span aria-hidden="true">▶</span>
          Escuchar
        </button>
        {preferencia === "activada" && (
          <button
            type="button"
            className="boton-secundario"
            onClick={lectura.parar}
          >
            <span aria-hidden="true">■</span>
            Parar
          </button>
        )}
      </div>

      {SECCIONES_PRIVACIDAD.map((seccion) => (
        <section key={seccion.titulo} className="privacidad-seccion">
          <h2>{seccion.titulo}</h2>
          <ul>
            {seccion.frases.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby={idEleccion}>
        <h2 id={idEleccion}>Tu elección</h2>
        {!aceptado && (
          <p>
            Para usar Mi Sitio tienes que aceptar. Si no aceptas, este móvil se
            desvincula.
          </p>
        )}
        <form onSubmit={guardarEleccion}>
          <fieldset className="eleccion">
            <legend>¿Qué hacemos con tus datos al terminar la estancia?</legend>
            {(Object.keys(OPCIONES) as Opcion[]).map((clave) => (
              <div key={clave} className="opcion">
                <input
                  type="radio"
                  id={`${idOpcion}-${clave}`}
                  name="guardar-perfil"
                  value={clave}
                  checked={opcion === clave}
                  onChange={() => setOpcion(clave)}
                  aria-describedby={`${idOpcion}-${clave}-detalle`}
                />
                <label htmlFor={`${idOpcion}-${clave}`}>
                  {OPCIONES[clave].nombre}
                </label>
                <p id={`${idOpcion}-${clave}-detalle`}>
                  {OPCIONES[clave].detalle}
                </p>
              </div>
            ))}
          </fieldset>
          <div className="acciones">
            <button type="submit">
              {aceptado ? "Guardar mi elección" : "Aceptar y continuar"}
            </button>
            {!aceptado && (
              <button
                type="button"
                className="boton-secundario"
                onClick={() => void noAcepto()}
              >
                No acepto
              </button>
            )}
          </div>
        </form>
        {guardado && <p className="mensaje">{guardado}</p>}
        {errorEleccion && (
          <p className="error-campo">
            <span aria-hidden="true">⚠ </span>
            {errorEleccion}
          </p>
        )}
      </section>

      <section aria-labelledby={idBorrar}>
        <h2 id={idBorrar}>Borrar tus datos</h2>
        <p>
          Se borran tu perfil, tus objetos y tus avisos, y este móvil deja de
          estar vinculado.
        </p>
        <button
          ref={botonBorrar}
          type="button"
          className="boton-borrar"
          onClick={abrirDialogo}
        >
          Borrar mis datos ahora
        </button>
      </section>

      <dialog
        ref={dialogo}
        className="dialogo"
        aria-labelledby={idDialogoTitulo}
        aria-describedby={idDialogoTexto}
        onClose={alCerrarDialogo}
      >
        <h2 id={idDialogoTitulo}>¿Borrar tus datos?</h2>
        <p id={idDialogoTexto}>
          Se borran tu perfil, tus objetos y tus avisos. No se puede deshacer.
        </p>
        {errorBorrar && (
          <p className="error-campo" role="alert">
            <span aria-hidden="true">⚠ </span>
            {errorBorrar}
          </p>
        )}
        <div className="acciones">
          <button
            type="button"
            className="boton-borrar"
            onClick={() => void confirmarBorrado()}
          >
            Sí, borrar mis datos
          </button>
          <button
            ref={botonCancelar}
            type="button"
            className="boton-secundario"
            onClick={cerrarDialogo}
          >
            Cancelar
          </button>
        </div>
      </dialog>

      {aceptado && (
        <p>
          <Link className="enlace-suelto" to={RUTA_INICIO_HUESPED}>
            Volver a tu habitación
          </Link>
        </p>
      )}
    </Pantalla>
  );
}

/**
 * «Escuchar»: dice el texto de privacidad entero con la voz de la app
 * (SPEC-014): por el lector de pantalla y, si la voz de la app está activada,
 * en voz alta. Al salir de la pantalla se corta, salvo que otra cosa se haya
 * dicho después (`olvidar`), para no cortarla.
 */
function useLectura() {
  const leyendo = useRef(false);

  useEffect(
    () => () => {
      if (leyendo.current) callar();
    },
    [],
  );

  function escuchar() {
    leyendo.current = true;
    decir(trozosParaLeer().join(" "));
  }

  function parar() {
    leyendo.current = false;
    callar();
  }

  /** Lo siguiente que se dice ya no es el texto de privacidad. */
  function olvidar() {
    leyendo.current = false;
  }

  return { escuchar, parar, olvidar };
}
