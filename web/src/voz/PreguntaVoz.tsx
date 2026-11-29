import { useId } from "react";

import { decir } from "./decir";
import { guardarPreferenciaVoz, type PreferenciaVoz } from "./preferencia";

interface Props {
  /** Al responder, la pregunta desaparece: aquí se lleva el foco a otro sitio. */
  onRespondida?: (preferencia: PreferenciaVoz) => void;
}

/**
 * La primera vez: «¿Usas un lector de pantalla?». Con lector, la voz de la app
 * se queda apagada para que no se pisen las dos voces; sin él, se activa.
 *
 * En iPhone, el toque en «No» es el que desbloquea speechSynthesis: la frase
 * de confirmación se dice dentro del toque.
 */
export function PreguntaVoz({ onRespondida }: Props) {
  const id = useId();

  function responder(preferencia: PreferenciaVoz) {
    guardarPreferenciaVoz(preferencia);
    if (preferencia === "activada") decir("Voz de la app activada.");
    onRespondida?.(preferencia);
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="pregunta-voz">
      <h2 id={`${id}-titulo`}>
        ¿Usas un lector de pantalla como VoiceOver o TalkBack?
      </h2>
      <p>
        Si lo usas, la app te habla a través de él. Si no, la app puede leerte
        en voz alta el estado y los avisos.
      </p>
      <div className="botonera">
        <button type="button" onClick={() => responder("desactivada")}>
          Sí, uso lector de pantalla
        </button>
        <button type="button" onClick={() => responder("activada")}>
          No, que me hable la app
        </button>
      </div>
      <p>Lo puedes cambiar después en «Voz de la app».</p>
    </section>
  );
}
