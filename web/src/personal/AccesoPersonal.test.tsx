// Al leer una etiqueta, /personal abre la ficha en el acto y le dice que viene
// de un QR: el aviso de la ficha confirma la lectura, porque el anuncio del
// lector se cortaría al cambiar de pantalla.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { AccesoPersonal } from "./AccesoPersonal";
import type { EstadoFicha } from "./ficha";

const lector = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

// El lector de verdad pide la cámara. Aquí se guarda lo que recibe y se
// simula una lectura llamando a su onLeida.
vi.mock("../qr/LectorQR", () => ({
  LectorQR: (props: Record<string, unknown>) => {
    lector.props = props;
    return null;
  },
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function Destino() {
  const { pathname, state } = useLocation();
  const leidaQr = (state as EstadoFicha | null)?.leidaQr;
  return (
    <p id="destino">
      {pathname}|{leidaQr ? "qr" : "sin qr"}
    </p>
  );
}

let contenedor: HTMLDivElement;
let raiz: Root;

const destino = () => contenedor.querySelector("#destino")?.textContent;

describe("/personal", () => {
  beforeEach(async () => {
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
    await act(async () => {
      raiz.render(
        <MemoryRouter initialEntries={["/personal"]}>
          <Routes>
            <Route path="/personal" element={<AccesoPersonal />} />
            <Route
              path="/personal/habitacion/:habitacion"
              element={<Destino />}
            />
          </Routes>
        </MemoryRouter>,
      );
    });
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    lector.props = null;
  });

  it("al leer una etiqueta abre la ficha en el acto, marcada como leída por QR", async () => {
    expect(lector.props?.anunciarLectura).toBe(false);

    const etiqueta: EtiquetaQR = {
      habitacion: "214",
      tipo: "zona",
      id: "mesilla-derecha",
    };
    const onLeida = lector.props?.onLeida as (e: EtiquetaQR) => void;
    await act(async () => onLeida(etiqueta));

    expect(destino()).toBe("/personal/habitacion/214|qr");
  });

  it("con el número tecleado abre la ficha sin la marca del QR", async () => {
    const campo = contenedor.querySelector("input");
    if (!campo) throw new Error("No está el campo");
    await act(async () => {
      const poner = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      poner?.call(campo, "214");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const enviar = [...contenedor.querySelectorAll("button")].find(
      (boton) => boton.textContent === "Ver la ficha",
    );
    await act(async () => enviar?.click());

    expect(destino()).toBe("/personal/habitacion/214|sin qr");
  });
});
