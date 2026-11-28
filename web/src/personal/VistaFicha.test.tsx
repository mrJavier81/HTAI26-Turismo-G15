import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { crearClienteMock } from "../api/mock";
import type { Ficha, Habitacion, ObjetoEstancia } from "../contrato/tipos";
import { VistaFicha } from "./VistaFicha";

const mock = crearClienteMock();
const habitacion: Habitacion = await mock.habitacion("214");
/** La ficha de la 214 al empezar la demo: los objetos del hotel, sin capturas. */
const inicial: Ficha = {
  ...(await mock.ficha("214")),
  intervencion_abierta: null,
};

const botella: ObjetoEstancia = {
  ...inicial.objetos[0],
  id: "obj-botella",
  clase: "botella",
  origen: "personal",
  nivel: "imprescindible",
  zona_id: "mesilla-derecha",
};

function pintar(ficha: Ficha, falloEmpezar: string | null = null): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <VistaFicha
        habitacion={habitacion}
        ficha={ficha}
        empezando={false}
        falloEmpezar={falloEmpezar}
        onEmpezar={() => undefined}
      />
    </MemoryRouter>,
  );
}

describe("ficha de la habitación", () => {
  it("no enseña código de estancia, id de estancia ni perfil (criterio 2)", () => {
    const html = pintar(inicial);

    expect(html).not.toContain("214001");
    expect(html).not.toContain("est-demo");
    expect(html).not.toMatch(/huésped|motivo/i);
  });

  it("enseña las insignias y las zonas de paso", () => {
    const html = pintar(inicial);

    expect(html).toContain("1 imprescindible");
    expect(html).toContain("2 zonas de paso");
    expect(html).toContain("Avisar antes de entrar");
    expect(html).toContain("De la entrada a la cama");
    expect(html).toContain("De la cama al baño");
  });

  it("antes de la captura de entrada, dice que falta localizar el imprescindible", () => {
    expect(pintar(inicial)).toContain(
      "Sin localizar todavía: 1 imprescindible. La captura de entrada dirá dónde está.",
    );
  });

  it("el imprescindible lleva icono y la palabra, no solo color (criterio 4)", () => {
    const html = pintar({ ...inicial, objetos: [botella, ...inicial.objetos] });

    expect(html).toMatch(
      /class="nivel nivel-imprescindible"><span aria-hidden="true">❗<\/span>Imprescindible/,
    );
    expect(html).not.toContain("Sin localizar todavía");
  });

  it("marca las zonas «no tocar» y los objetos personales sin clase (criterio 6)", () => {
    const reservado = {
      id: "obj-personal-1",
      origen: "personal",
      zona_id: "mesilla-derecha",
      situacion: "sin_confirmar",
    } as ObjetoEstancia;
    const html = pintar({
      ...inicial,
      objetos: [...inicial.objetos, reservado],
      no_tocar: ["mesilla-izquierda"],
    });

    expect(html).toMatch(/Mesilla izquierda.*No tocar/);
    expect(html).toContain("Objeto personal · no tocar");
  });

  it("sin intervención abierta ofrece «Empezar» (criterio 7)", () => {
    expect(pintar(inicial)).toMatch(/<button[^>]*>Empezar<\/button>/);
  });

  it("con una intervención abierta, «Continuar» lleva a su fase (criterio 8)", () => {
    const abierta = {
      id: "int-7",
      estancia_id: "est-demo",
      rol: "limpieza" as const,
      zonas: [],
      zonas_capturadas: [],
      iniciada_en: "2026-12-04T11:00:00+01:00",
      cerrada_en: null,
    };

    const entrada = pintar({
      ...inicial,
      intervencion_abierta: { ...abierta, fase: "entrada" },
    });
    expect(entrada).toContain('href="/personal/intervencion/int-7/entrada"');
    expect(entrada).toContain(">Continuar</a>");
    expect(entrada).not.toContain(">Empezar<");

    const salida = pintar({
      ...inicial,
      intervencion_abierta: { ...abierta, fase: "salida" },
    });
    expect(salida).toContain('href="/personal/intervencion/int-7/salida"');
  });

  it("une el fallo de «Empezar» a su botón", () => {
    const html = pintar(inicial, "No hay conexión con el servidor.");

    const describe = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describe).toBeTruthy();
    expect(html).toContain(`<p id="${describe}" role="alert"`);
  });

  it("sin estancia activa solo dice que no tiene Mi Sitio (criterio 9)", () => {
    const html = pintar({
      ...inicial,
      estancia_id: null,
      objetos: [],
      pasos: [],
    });

    expect(html).toBe("<p>Esta habitación no tiene Mi Sitio.</p>");
  });
});
