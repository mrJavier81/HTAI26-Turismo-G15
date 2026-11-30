import { useEffect, useState } from "react";
import { Link } from "react-router";

import { Pantalla } from "../comun/Pantalla";
import { decir } from "../voz/decir";
import { deletrearCodigo } from "./deletrearCodigo";

const VELOCIDAD_CODIGO = 0.65;
const DATOS_BORRADOS = "Se han borrado los datos de tu estancia.";

export function ResultadoCheckout({ codigo }: { codigo: string | null }) {
  const [mensaje, setMensaje] = useState("");
  const nombres = codigo ? deletrearCodigo(codigo) : [];
  const deletreado = nombres.join(". ") + ".";

  useEffect(() => {
    if (codigo) {
      decir(`Tu código de vinculación. ${deletreado}`, {
        velocidad: VELOCIDAD_CODIGO,
      });
    } else {
      decir(DATOS_BORRADOS);
    }
  }, [codigo, deletreado]);

  async function copiar() {
    if (!codigo) return;
    let texto = "Código de vinculación copiado.";
    try {
      await navigator.clipboard.writeText(codigo);
    } catch {
      texto =
        "No se ha podido copiar. Puedes seleccionar el código o volver a escucharlo.";
    }
    setMensaje(texto);
    decir(texto);
  }

  return (
    <Pantalla
      titulo={codigo ? "Tu código de vinculación" : "Estancia finalizada"}
    >
      {codigo ? (
        <>
          <p>
            Guarda este código. Podrás usarlo después de vincular tu próxima
            estancia.
          </p>
          <p className="codigo-perfil" aria-hidden="true">
            {codigo}
          </p>
          <p className="solo-lector">{deletreado}</p>
          <div className="acciones">
            <button type="button" onClick={() => void copiar()}>
              Copiar código de vinculación
            </button>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => decir(deletreado, { velocidad: VELOCIDAD_CODIGO })}
            >
              Volver a escuchar el código
            </button>
          </div>
          {mensaje && <p className="mensaje">{mensaje}</p>}
          <details className="deletreo-perfil">
            <summary>Leer carácter por carácter</summary>
            <ol>
              {nombres.map((nombre, posicion) => (
                <li key={posicion}>{nombre}</li>
              ))}
            </ol>
          </details>
        </>
      ) : (
        <p>{DATOS_BORRADOS}</p>
      )}
      <p>
        <Link className="boton boton-secundario" to="/" replace>
          Volver al menú principal
        </Link>
      </p>
    </Pantalla>
  );
}
