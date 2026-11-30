import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { guardarRol, leerRol } from "../api/sesion";
import {
  guardarEstanciaVinculada,
  limpiarCodigo,
  olvidarMensajePendiente,
  useEstanciaVinculada,
  verCodigoPerfilPendiente,
  verMensajePendiente,
} from "../comun/estanciaVinculada";
import { Pantalla } from "../comun/Pantalla";
import { decir } from "../voz/decir";
import { CargarPerfil } from "./CargarPerfil";
import { deletrearCodigo } from "./deletrearCodigo";
import "./huesped.css";

const SIN_RESPUESTA = "No se ha podido vincular. Vuelve a intentarlo.";
const VELOCIDAD_CODIGO = 0.65;

/**
 * /huesped/vincular (SPEC-013): el huésped escribe el código de seis cifras
 * de su reserva, o llega con ?codigo= en el enlace. Al vincular, la guardia
 * de rutas lo lleva a privacidad la primera vez y al inicio después.
 */
export function Vincular() {
  const vinculada = useEstanciaVinculada();
  if (vinculada?.estado === "reservada" && vinculada.consentimiento?.aceptado) {
    return <CargarPerfil estanciaId={vinculada.id} />;
  }
  return <VincularEstancia />;
}

function VincularEstancia() {
  const [parametros] = useSearchParams();
  const codigoEnlace = parametros.get("codigo");

  const [codigo, setCodigo] = useState(codigoEnlace ?? "");
  // Cada fallo es un objeto nuevo, para devolver el foco al campo aunque se repita el texto.
  const [error, setError] = useState<{ texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Por qué se ha llegado aquí al desvincular: «Tus datos se han borrado».
  const [mensaje] = useState(verMensajePendiente);
  const [codigoPerfil] = useState(verCodigoPerfilPendiente);
  const nombresCodigo = codigoPerfil ? deletrearCodigo(codigoPerfil) : [];
  const codigoDeletreado = codigoPerfil ? nombresCodigo.join(". ") + "." : null;

  const campo = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);
  const enlaceUsado = useRef(false);

  const idCampo = useId();
  const idAyuda = useId();
  const idError = useId();

  useEffect(() => {
    if (!mensaje) return;
    if (codigoDeletreado) {
      decir(`${mensaje} ${codigoDeletreado}`, { velocidad: VELOCIDAD_CODIGO });
    } else {
      decir(mensaje);
    }
    olvidarMensajePendiente();
  }, [mensaje, codigoDeletreado]);

  // El error ya está pintado y unido al campo: el foco vuelve a él.
  useEffect(() => {
    if (error) campo.current?.focus();
  }, [error]);

  async function vincular(texto: string) {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    // Quien llega con el enlace de la reserva no ha pasado por la portada.
    if (leerRol() !== "huesped") guardarRol("huesped");
    try {
      const { estancia } = await api.vincular(limpiarCodigo(texto));
      setError(null);
      guardarEstanciaVinculada(estancia);
    } catch (e) {
      const texto = e instanceof FalloApi ? e.detail : SIN_RESPUESTA;
      setError({ texto });
      decir(texto, { urgente: true });
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  const vincularConEnlace = useEffectEvent((texto: string) => {
    void vincular(texto);
  });

  useEffect(() => {
    if (!codigoEnlace || enlaceUsado.current) return;
    enlaceUsado.current = true;
    vincularConEnlace(codigoEnlace);
  }, [codigoEnlace]);

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void vincular(codigo);
  }

  return (
    <Pantalla titulo="Vincula tu estancia">
      {mensaje && <p className="mensaje">{mensaje}</p>}
      {codigoDeletreado && (
        <section aria-label="Tu código de perfil">
          <p className="codigo-perfil">
            <span aria-hidden="true">{codigoPerfil}</span>
            <span className="solo-lector">{codigoDeletreado}</span>
          </p>
          <button
            type="button"
            onClick={() =>
              decir(codigoDeletreado, { velocidad: VELOCIDAD_CODIGO })
            }
          >
            Volver a escuchar el código
          </button>
          <details className="deletreo-perfil">
            <summary>Leer carácter por carácter</summary>
            <ol>
              {nombresCodigo.map((nombre, posicion) => (
                <li key={posicion}>{nombre}</li>
              ))}
            </ol>
          </details>
        </section>
      )}
      <p>
        Escribe el código de seis cifras que te llegó con tu reserva. No hace
        falta crear una cuenta.
      </p>
      <form onSubmit={alEnviar} noValidate>
        <div className="campo">
          <label htmlFor={idCampo}>Código de tu estancia</label>
          <p id={idAyuda} className="ayuda">
            Son seis cifras. Puedes pegarlas.
          </p>
          <input
            ref={campo}
            id={idCampo}
            name="codigo"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            spellCheck={false}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${idAyuda} ${idError}` : idAyuda}
          />
          {error && (
            <p id={idError} className="error-campo">
              <span aria-hidden="true">⚠ </span>
              {error.texto}
            </p>
          )}
        </div>
        <button type="submit" aria-disabled={enviando || undefined}>
          {enviando ? "Comprobando…" : "Vincular"}
        </button>
      </form>
    </Pantalla>
  );
}
