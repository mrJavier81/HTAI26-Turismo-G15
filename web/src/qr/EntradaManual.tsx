import { useId, useState, type Ref } from "react";

import type { Habitacion } from "../contrato/tipos";
import type { EtiquetaQR } from "./parsearEtiqueta";

interface Props {
  habitacion: Habitacion;
  onLeida: (etiqueta: EtiquetaQR) => void;
  tituloRef?: Ref<HTMLHeadingElement>;
}

export function EntradaManual({ habitacion, onLeida, tituloRef }: Props) {
  const id = useId();
  const [numero, setNumero] = useState(habitacion.id);
  const [error, setError] = useState("");

  return (
    <section>
      <h2 ref={tituloRef} tabIndex={-1}>
        Entrada manual
      </h2>
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          const entrada = numero.trim();
          if (!/^\d+$/.test(entrada)) {
            setError("Escribe el número de habitación, por ejemplo 214.");
            return;
          }
          setError("");
          onLeida({ habitacion: entrada, tipo: "puerta", id: null });
        }}
      >
        <label htmlFor={id}>Número de habitación</label>{" "}
        <input
          id={id}
          inputMode="numeric"
          value={numero}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(evento) => {
            setNumero(evento.target.value);
            setError("");
          }}
        />{" "}
        <button type="submit">Elegir habitación</button>
        {error && (
          <p id={`${id}-error`} role="alert">
            {error}
          </p>
        )}
      </form>
      <h3>Zonas de la habitación {habitacion.id}</h3>
      <ul className="lista-botones">
        {habitacion.zonas.map((zona) => (
          <li key={zona.id}>
            <button
              type="button"
              onClick={() =>
                onLeida({
                  habitacion: habitacion.id,
                  tipo: "zona",
                  id: zona.id,
                })
              }
            >
              {zona.nombre}
            </button>
          </li>
        ))}
      </ul>
      <h3>Zonas de paso</h3>
      <ul className="lista-botones">
        {habitacion.pasos.map((paso) => (
          <li key={paso.id}>
            <button
              type="button"
              onClick={() =>
                onLeida({
                  habitacion: habitacion.id,
                  tipo: "paso",
                  id: paso.id,
                })
              }
            >
              {paso.nombre}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
