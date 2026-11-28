import { useId } from "react";

import { callar, decir } from "./decir";
import { guardarPreferenciaVoz, usePreferenciaVoz } from "./preferencia";

/** La casilla «Voz de la app», para cambiar lo que se respondió en <PreguntaVoz />. */
export function AjusteVoz() {
  const id = useId();
  const activada = usePreferenciaVoz() === "activada";

  return (
    <section aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Voz de la app</h2>
      <div className="casilla">
        <input
          id={`${id}-casilla`}
          type="checkbox"
          checked={activada}
          aria-describedby={`${id}-ayuda`}
          onChange={(evento) => {
            const activar = evento.target.checked;
            guardarPreferenciaVoz(activar ? "activada" : "desactivada");
            // Dentro del toque: en iPhone es lo que desbloquea la voz.
            if (activar) decir("Voz de la app activada.");
            else callar();
          }}
        />
        <label htmlFor={`${id}-casilla`}>
          La app lee en voz alta el estado y los avisos
        </label>
      </div>
      <p id={`${id}-ayuda`}>
        Déjala apagada si usas VoiceOver o TalkBack: si no, se oyen dos voces.
      </p>
    </section>
  );
}
