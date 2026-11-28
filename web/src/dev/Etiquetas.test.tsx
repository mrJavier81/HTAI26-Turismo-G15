import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { Etiquetas } from "./Etiquetas";

function renderizar(entrada: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[entrada]}>
      <Etiquetas />
    </MemoryRouter>,
  );
}

describe("hoja de etiquetas", () => {
  it("imprime la puerta, cuatro zonas y dos pasos de la habitación 214", () => {
    const hoja = renderizar("/dev/etiquetas?habitacion=214");
    expect(hoja.match(/<svg\b/g)).toHaveLength(7);
    expect(hoja).toContain("/q/214/puerta");
    expect(hoja).toContain("/q/214/zona/mesilla-derecha");
    expect(hoja).toContain("/q/214/paso/cama-bano");
  });

  it("de una habitación que no está en la demo, imprime solo la puerta", () => {
    const hoja = renderizar("/dev/etiquetas?habitacion=315");
    expect(hoja.match(/<svg\b/g)).toHaveLength(1);
    expect(hoja).toContain("/q/315/puerta");
    expect(hoja).toContain("no está en la demo");
  });

  it("ofrece volver a la habitación de demo si el número no es válido", () => {
    const hoja = renderizar("/dev/etiquetas?habitacion=abc");
    expect(hoja).not.toContain("<svg");
    expect(hoja).toContain("?habitacion=214");
  });
});
