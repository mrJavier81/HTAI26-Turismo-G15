import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { Pantalla } from "../comun/Pantalla";
import { LectorQR } from "../qr/LectorQR";
import type { EstadoFicha } from "./ficha";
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

  function abrir(habitacion: string, estado?: EstadoFicha) {
    navegar(`/personal/habitacion/${encodeURIComponent(habitacion)}`, {
      state: estado,
    });
  }

  return (
    <Pantalla titulo="Escanea la puerta">
      <p>
        Escanea la etiqueta QR de la puerta para ver la ficha de la habitación.
        Si no se puede, escribe el número.
      </p>
      {/* Cualquier etiqueta de la habitación sirve: todas llevan su número.
          La ficha se abre en el acto. El lector QR no anuncia la lectura,
          porque el cambio de pantalla lo cortaría: lo dice el aviso de carga
          de la ficha, que empieza por «Etiqueta leída.». */}
      <LectorQR
        anunciarLectura={false}
        onLeida={(etiqueta) => abrir(etiqueta.habitacion, { leidaQr: true })}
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
