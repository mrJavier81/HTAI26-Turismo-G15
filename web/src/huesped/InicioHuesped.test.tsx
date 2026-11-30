// La pantalla `/huesped` (SPEC-014), con el cliente mock y un lector QR falso.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { guardarCodigoEstancia, guardarRol } from "../api/sesion";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { olvidarUltimo } from "../voz/decir";
import { guardarPreferenciaVoz, leerPreferenciaVoz } from "../voz/preferencia";
import { RegionAnuncios } from "../voz/RegionAnuncios";
import { InicioHuesped } from "./InicioHuesped";

vi.mock("../api/cliente", async () => {
  const { crearClienteMock } = await import("../api/mock");
  return { api: crearClienteMock() };
});

const lector = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

vi.mock("../qr/LectorQR", () => ({
  LectorQR: (props: { onLeida: (etiqueta: EtiquetaQR) => void }) => {
    lector.props = props;
    const { onLeida } = props;
    return (
      <>
        <button
          type="button"
          onClick={() =>
            onLeida({ habitacion: "214", tipo: "puerta", id: null })
          }
        >
          Leer la 214
        </button>
        <button
          type="button"
          onClick={() =>
            onLeida({ habitacion: "216", tipo: "puerta", id: null })
          }
        >
          Leer la 216
        </button>
      </>
    );
  },
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/huesped"]}>
        <Routes>
          <Route path="/huesped" element={<InicioHuesped />} />
          <Route
            path="/huesped/vincular"
            element={<p id="destino">Vincular</p>}
          />
        </Routes>
        <RegionAnuncios />
      </MemoryRouter>,
    );
  });
}

async function pulsar(texto: string) {
  const control = [...contenedor.querySelectorAll("button, a")].find(
    (elemento) => elemento.textContent === texto,
  );
  if (!(control instanceof HTMLElement)) throw new Error(`No está «${texto}»`);
  await act(async () => control.click());
}

/** Lo último anunciado: la región escribe el texto 100 ms después. */
async function anunciado(): Promise<string> {
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
  return contenedor.querySelector('[role="status"]')?.textContent ?? "";
}

const texto = () => contenedor.textContent ?? "";

describe("InicioHuesped", () => {
  beforeEach(() => {
    localStorage.clear();
    olvidarUltimo();
    guardarRol("huesped");
    guardarCodigoEstancia("214001");
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    lector.props = null;
  });

  it("criterio 9: sin estancia vinculada, lleva a /huesped/vincular", async () => {
    guardarCodigoEstancia(null);
    await pintar();

    expect(contenedor.querySelector("#destino")?.textContent).toBe("Vincular");
  });

  it("criterio 3: enseña el resumen del estado y los avisos con su hora", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    expect(document.title).toBe("Tu habitación · Mi Sitio");
    expect(contenedor.querySelector("h1")?.textContent).toBe("Tu habitación");
    expect(contenedor.querySelector(".resumen")?.textContent).toBe(
      "Habitación 214. Todavía no hay ninguna revisión.",
    );
    // Del más reciente al más antiguo.
    const avisos = [...contenedor.querySelectorAll(".avisos li")];
    expect(avisos).toHaveLength(2);
    expect(avisos[1].textContent).toContain(
      "He anotado el cepillo de dientes a la izquierda del lavabo.",
    );
    expect(avisos[0].textContent).toContain(
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
    expect(avisos[0].querySelector("time")?.dateTime).toBe(
      "2026-12-03T10:42:00+00:00",
    );
    expect(
      contenedor.querySelector('a[href="/huesped/privacidad"]')?.textContent,
    ).toBe("Privacidad");
  });

  it("le dice al lector QR que aquí no hay entrada manual, para que no la ofrezca si la cámara falla (SPEC-015)", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    expect(lector.props?.entradaManual).toBe(false);
  });

  it("la primera vez pregunta por el lector de pantalla; al responder, deja el foco en el estado", async () => {
    await pintar();

    expect(texto()).toContain(
      "¿Usas un lector de pantalla como VoiceOver o TalkBack?",
    );
    await pulsar("No, que me hable la app");

    expect(leerPreferenciaVoz()).toBe("activada");
    expect(texto()).not.toContain("¿Usas un lector de pantalla");
    expect(document.activeElement?.textContent).toBe("Estado");
    const casilla = contenedor.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(casilla?.checked).toBe(true);
    expect(await anunciado()).toBe("Voz de la app activada.");
  });

  it("criterio 7: «Repetir el último aviso» dice el más reciente si aún no se ha dicho nada", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    await pulsar("Repetir el último aviso");

    expect(await anunciado()).toBe(
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
  });

  it("criterio 7: después, repite lo último que ha dicho la app", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();
    await pulsar("Escuchar");
    expect(await anunciado()).toBe(
      "Habitación 214. Todavía no hay ninguna revisión.",
    );

    await pulsar("Repetir el último aviso");

    expect(await anunciado()).toBe(
      "Habitación 214. Todavía no hay ninguna revisión.",
    );
  });

  it("criterio 5: al escanear otra puerta, lo dice y se ve escrito", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    await pulsar("Leer la 216");

    expect(await anunciado()).toBe("Esta es la 216. Tu habitación es la 214.");
    expect(contenedor.querySelector(".lectura")?.textContent).toBe(
      "Al escanear: Esta es la 216. Tu habitación es la 214.",
    );
  });

  it("criterio 4: al escanear su puerta, dice el resumen y los avisos sin oír", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    await pulsar("Leer la 214");

    expect(await anunciado()).toBe(
      "Habitación 214. Todavía no hay ninguna revisión. " +
        "He anotado el cepillo de dientes a la izquierda del lavabo. " +
        "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
  });

  // --- SPEC-020: deshacer lo que se ha anotado en el perfil ---

  const NOMBRE_DESHACER =
    "Deshacer: He anotado el cepillo de dientes a la izquierda del lavabo.";

  function botonesDeshacer() {
    return [
      ...contenedor.querySelectorAll<HTMLButtonElement>(".avisos button"),
    ];
  }

  it("SPEC-020, criterio 7: el aviso del perfil lleva «Deshacer» con su nombre completo", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    const botones = botonesDeshacer();
    expect(botones).toHaveLength(1);
    expect(botones[0].tagName).toBe("BUTTON");
    expect(botones[0].type).toBe("button");
    expect(botones[0].textContent).toBe("Deshacer");
    expect(botones[0].getAttribute("aria-label")).toBe(NOMBRE_DESHACER);
    // Solo en el aviso que se puede deshacer, no en el de limpieza.
    expect(botones[0].closest("li")?.textContent).toContain("He anotado");
  });

  it("SPEC-020, criterio 8: al deshacer se oye lo deshecho y el foco no se pierde", async () => {
    guardarPreferenciaVoz("desactivada");
    await pintar();

    botonesDeshacer()[0].focus();
    await act(async () => botonesDeshacer()[0].click());

    expect(await anunciado()).toBe(
      "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.",
    );
    expect(botonesDeshacer()).toHaveLength(0);
    expect(document.activeElement?.textContent).toBe("Avisos");
    const avisos = [...contenedor.querySelectorAll(".avisos li")];
    expect(avisos).toHaveLength(3);
    expect(avisos[0].textContent).toContain(
      "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.",
    );
  });

  it("SPEC-020: tras deshacer, el sondeo no repite el aviso «Deshecho»", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      guardarPreferenciaVoz("desactivada");
      await pintar();
      await act(async () => botonesDeshacer()[0].click());
      expect(await anunciado()).toContain("Deshecho.");

      // Otra frase, para ver si la siguiente vuelta vuelve a decir algo.
      await act(async () => {
        const { anunciar } = await import("../voz/anunciar");
        anunciar("marca");
      });
      expect(await anunciado()).toBe("marca");
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_500);
      });

      expect(await anunciado()).toBe("marca");
    } finally {
      vi.useRealTimers();
    }
  });
});
