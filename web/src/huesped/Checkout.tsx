import { useRef, useState } from "react";
import { Link } from "react-router";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import {
  desvincularConMensaje,
  useEstanciaVinculada,
} from "../comun/estanciaVinculada";
import { Pantalla } from "../comun/Pantalla";
import type { CuerpoCheckout } from "../contrato/tipos";
import "./huesped.css";

export function Checkout() {
  const estancia = useEstanciaVinculada();
  const [opcion, elegir] = useState<CuerpoCheckout["perfil"]>("borrar");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const revisar = useRef<HTMLButtonElement>(null);

  async function confirmar() {
    if (!estancia || ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setError("");
    try {
      const resultado = await api.checkout(estancia.id, { perfil: opcion });
      desvincularConMensaje(
        resultado
          ? "Has finalizado tu estancia. Guarda este código para recuperar tu perfil."
          : "Has finalizado tu estancia y se han borrado tus datos.",
        resultado?.codigo_perfil,
      );
    } catch (e) {
      setError(
        e instanceof FalloApi
          ? e.detail
          : "Comprueba la conexión y vuelve a intentarlo.",
      );
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo="Finalizar mi estancia">
      <p>
        Al salir, el hotel borra los datos de tu estancia. Puedes conservar la
        ubicación de tus objetos para la próxima visita.
      </p>
      <fieldset className="eleccion">
        <legend>¿Qué quieres hacer con tu perfil?</legend>
        <div className="opcion">
          <input
            id="borrar-perfil"
            type="radio"
            name="checkout"
            checked={opcion === "borrar"}
            onChange={() => elegir("borrar")}
          />
          <label htmlFor="borrar-perfil">Borrar todo</label>
        </div>
        <div className="opcion">
          <input
            id="guardar-perfil"
            type="radio"
            name="checkout"
            checked={opcion === "guardar"}
            onChange={() => elegir("guardar")}
          />
          <label htmlFor="guardar-perfil">
            Guardar mi perfil para la próxima vez
          </label>
        </div>
      </fieldset>
      <button
        type="button"
        ref={revisar}
        onClick={() => {
          setError("");
          dialogo.current?.showModal();
          cancelar.current?.focus();
        }}
      >
        Revisar y finalizar
      </button>
      <p>
        <Link className="enlace-suelto" to="/huesped">
          Volver a tu habitación
        </Link>
      </p>
      <dialog
        className="dialogo"
        ref={dialogo}
        aria-labelledby="confirmar-checkout"
        aria-describedby="efecto-checkout"
        onCancel={(e) => {
          if (ocupado.current) e.preventDefault();
        }}
        onClose={() => revisar.current?.focus()}
      >
        <h2 id="confirmar-checkout">¿Finalizar la estancia?</h2>
        <p id="efecto-checkout">
          {opcion === "guardar"
            ? "Recibirás un código para recuperar tu perfil. El hotel borrará su copia."
            : "Se borrarán tu perfil y los datos de esta estancia."}{" "}
          El código de la estancia dejará de funcionar.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="acciones">
          <button
            ref={cancelar}
            type="button"
            aria-disabled={enviando || undefined}
            onClick={() => {
              if (!ocupado.current) dialogo.current?.close();
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            aria-disabled={enviando || undefined}
            onClick={() => void confirmar()}
          >
            {opcion === "guardar"
              ? "Guardar perfil y finalizar"
              : "Borrar todo y finalizar"}
          </button>
        </div>
      </dialog>
    </Pantalla>
  );
}
