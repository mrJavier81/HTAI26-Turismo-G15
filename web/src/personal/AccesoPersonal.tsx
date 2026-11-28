import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { Pantalla } from "../comun/Pantalla";
import { LectorQR } from "../qr/LectorQR";
import { ESPERA_TRAS_LEER_MS, describirLectura } from "./ficha";
import "./personal.css";

/**
 * `/personal`: escanear la puerta o escribir el número de la habitación.
 *
 * No usa <EntradaManual> de SPEC-008: pide una habitación ya conocida y ofrece
 * las zonas, que en la puerta no hacen falta. Basta con el número.
 */
export function AccesoPersonal() {
  const navegar = useNavigate();
  const id = useId();
  const manual = useRef<HTMLHeadingElement>(null);
  const [numero, setNumero] = useState("");
  const [error, setError] = useState("");
  const espera = useRef<number | undefined>(undefined);

  // Si se sale de la pantalla antes de tiempo, no se abre la ficha después.
  useEffect(() => () => window.clearTimeout(espera.current), []);

  function abrir(habitacion: string) {
    navegar(`/personal/habitacion/${encodeURIComponent(habitacion)}`);
  }

  return (
    <Pantalla titulo="Escanea la puerta">
      <p>
        Escanea la etiqueta QR de la puerta para ver la ficha de la habitación.
        Si no se puede, escribe el número.
      </p>
      {/* Cualquier etiqueta de la habitación sirve: todas llevan su número.
          La ficha se abre un momento después, para que el lector de pantalla
          diga antes qué etiqueta se ha leído. */}
      <LectorQR
        describir={(etiqueta) => describirLectura(etiqueta.habitacion)}
        onLeida={(etiqueta) => {
          window.clearTimeout(espera.current);
          espera.current = window.setTimeout(
            () => abrir(etiqueta.habitacion),
            ESPERA_TRAS_LEER_MS,
          );
        }}
        onFallo={() => manual.current?.focus()}
      />
      <section aria-labelledby={`${id}-titulo`}>
        <h2 id={`${id}-titulo`} ref={manual} tabIndex={-1}>
          Escribir el número
        </h2>
        <form
          className="formulario-habitacion"
          noValidate
          onSubmit={(evento) => {
            evento.preventDefault();
            const entrada = numero.trim();
            if (!/^\d+$/.test(entrada)) {
              setError(
                entrada
                  ? "Escribe solo cifras, por ejemplo 214."
                  : "Escribe el número de la habitación, por ejemplo 214.",
              );
              return;
            }
            abrir(entrada);
          }}
        >
          <label htmlFor={`${id}-numero`}>Número de habitación</label>
          <input
            id={`${id}-numero`}
            inputMode="numeric"
            autoComplete="off"
            value={numero}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(evento) => {
              setNumero(evento.target.value);
              setError("");
            }}
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="error-campo">
              {error}
            </p>
          )}
          <button type="submit">Ver la ficha</button>
        </form>
      </section>
    </Pantalla>
  );
}
