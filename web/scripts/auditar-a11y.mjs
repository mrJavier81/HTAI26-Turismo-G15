// Auditoría de accesibilidad que se puede repetir (SPEC-015): `npm run a11y`.
//
// Construye la web con el mock de la API, la sirve y recorre los dos flujos de
// la demo SOLO CON TECLADO en el Edge o el Chrome que ya está instalado. En
// cada parada, a 1280, 640 (zoom al 200 %) y 320 px, comprueba:
//
//   - las reglas A y AA de axe (WCAG 2.0, 2.1 y 2.2);
//   - que no hay ids duplicados, ni scroll horizontal, ni texto cortado;
//   - que nada se rompe con el espaciado de texto de WCAG 1.4.12;
//   - el tamaño de los botones: 44 px para el huésped y 56 px para el personal;
//   - el título del documento, el <h1> y el foco en el <h1> al cambiar de ruta;
//   - una vuelta entera con Tab: se llega a todo, en el orden de la pantalla,
//     con el foco visible, sin taparlo y sin quedarse atrapado.
//
// No sustituye a recorrer la app con VoiceOver y TalkBack: eso se hace a mano
// y se apunta en docs/accesibilidad.md.
//
// Sale con código 1 si algo falla. El detalle queda en
// node_modules/.cache/a11y/resultado.json, con una captura por parada.

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as moduloAxe from "@axe-core/playwright";
import { chromium } from "playwright-core";
import { build, preview } from "vite";

const AxeBuilder =
  moduloAxe.AxeBuilder ?? moduloAxe.default?.AxeBuilder ?? moduloAxe.default;

const raiz = fileURLToPath(new URL("..", import.meta.url));
const carpeta = path.join(raiz, "node_modules", ".cache", "a11y");
const carpetaWeb = path.join(carpeta, "web");
const carpetaCapturas = path.join(carpeta, "capturas");

const ETIQUETAS_AXE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const GRAVES = ["serious", "critical"];
/** Fuera de las etiquetas: que el nombre accesible contenga el texto que se ve (2.5.3). */
const REGLAS_DE_MAS = { "label-content-name-mismatch": { enabled: true } };
/** El tamaño mínimo de los botones en cada grupo de pantallas (tokens.css). */
const MINIMO = { huesped: 44, personal: 56 };
/** 640 px es una ventana de 1280 px con el zoom al 200 %. */
const ANCHOS = [1280, 640, 320];
const ALTO = { 1280: 800, 640: 800, 320: 640 };
const CODIGO_DEMO = "214001";

/** El espaciado que la página tiene que aguantar sin romperse (WCAG 1.4.12). */
const ESPACIADO = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important; }
  p { margin-bottom: 2em !important; }
`;

// --- Lo que se ejecuta dentro de la página ---------------------------------

/** Mide la pantalla tal como está: desbordes, ids, botones, título y <h1>. */
function inspeccionar(minimo) {
  const dialogo = document.querySelector("dialog[open]");
  const ambito = dialogo ?? document.body;
  const ancho = document.documentElement.clientWidth;

  const seVe = (el) => {
    if (el.closest("[hidden], [inert]")) return false;
    const estilo = getComputedStyle(el);
    if (estilo.visibility === "hidden" || estilo.display === "none")
      return false;
    const caja = el.getBoundingClientRect();
    return caja.width > 0 && caja.height > 0;
  };
  const nombre = (el) =>
    (
      el.getAttribute("aria-label") ||
      el.innerText ||
      el.labels?.[0]?.innerText ||
      el.value ||
      el.id ||
      el.tagName
    )
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60);
  const aLaVista = [...ambito.querySelectorAll("*")].filter(
    (el) => seVe(el) && !el.closest(".solo-lector"),
  );

  const seSalen = aLaVista
    .filter((el) => el.getBoundingClientRect().right > ancho + 1)
    .map((el) => `${el.tagName.toLowerCase()} «${nombre(el)}»`);
  const cortados = aLaVista
    .filter((el) => {
      const estilo = getComputedStyle(el);
      return (
        ["hidden", "clip"].includes(estilo.overflowX) &&
        el.scrollWidth > el.clientWidth + 1
      );
    })
    .map((el) => `${el.tagName.toLowerCase()} «${nombre(el)}»`);

  const cuenta = new Map();
  for (const el of document.querySelectorAll("[id]")) {
    cuenta.set(el.id, (cuenta.get(el.id) ?? 0) + 1);
  }
  const idsDuplicados = [...cuenta].filter(([, n]) => n > 1).map(([id]) => id);

  // El tamaño de lo que se toca. De una casilla o un radio cuenta también su
  // etiqueta. Un enlace dentro de una frase no tiene tamaño mínimo (2.5.8).
  const pequenos = [];
  const bajo24 = [];
  let enFrase = 0;
  const controles = ambito.querySelectorAll(
    "a[href], button, input:not([type=hidden]), select, textarea, summary",
  );
  for (const el of controles) {
    if (!seVe(el)) continue;
    const caja = el.getBoundingClientRect();
    let { left, top, right, bottom } = caja;
    if (el.matches("input[type=radio], input[type=checkbox]")) {
      for (const etiqueta of el.labels ?? []) {
        const c = etiqueta.getBoundingClientRect();
        left = Math.min(left, c.left);
        top = Math.min(top, c.top);
        right = Math.max(right, c.right);
        bottom = Math.max(bottom, c.bottom);
      }
    }
    const medida = {
      nombre: nombre(el),
      ancho: Math.round(right - left),
      alto: Math.round(bottom - top),
    };
    if (
      el.matches("a") &&
      getComputedStyle(el).display === "inline" &&
      [...el.parentElement.childNodes].some(
        (nodo) => nodo !== el && nodo.textContent.trim() !== "",
      )
    ) {
      enFrase += 1;
      continue;
    }
    if (medida.ancho < minimo - 0.5 || medida.alto < minimo - 0.5)
      pequenos.push(medida);
    if (medida.ancho < 24 || medida.alto < 24) bajo24.push(medida);
  }

  return {
    titulo: document.title,
    idioma: document.documentElement.lang,
    h1: [...document.querySelectorAll("h1")].filter(seVe).length,
    scrollHorizontal: document.documentElement.scrollWidth > ancho + 1,
    seSalen: seSalen.slice(0, 5),
    cortados: cortados.slice(0, 5),
    idsDuplicados,
    pequenos,
    bajo24,
    enFrase,
  };
}

/** Numera, en el orden del documento, todo aquello a lo que debe llegar Tab. */
function marcarTabulables() {
  const dialogo = document.querySelector("dialog[open]");
  const ambito = dialogo ?? document.body;
  const seVe = (el) => {
    if (el.closest("[hidden], [inert]")) return false;
    const estilo = getComputedStyle(el);
    if (estilo.visibility === "hidden" || estilo.display === "none")
      return false;
    const caja = el.getBoundingClientRect();
    return caja.width > 0 && caja.height > 0;
  };
  for (const el of document.querySelectorAll("[data-a11y]")) {
    delete el.dataset.a11y;
  }
  const candidatos = [
    ...ambito.querySelectorAll(
      "a[href], button, input, select, textarea, summary, [tabindex]",
    ),
  ].filter((el) => seVe(el) && !el.disabled && el.tabIndex >= 0);
  // De un grupo de radios, Tab entra en uno: el marcado o, si no hay, el primero.
  const vistos = new Set();
  const tabulables = candidatos.filter((el) => {
    if (el.type !== "radio") return true;
    const hayMarcado = candidatos.some(
      (otro) => otro.type === "radio" && otro.name === el.name && otro.checked,
    );
    const entra = hayMarcado ? el.checked : !vistos.has(el.name);
    vistos.add(el.name);
    return entra;
  });
  return tabulables.map((el, n) => {
    el.dataset.a11y = String(n);
    return (
      el.getAttribute("aria-label") ||
      el.innerText ||
      el.labels?.[0]?.innerText ||
      el.tagName
    )
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60);
  });
}

/** Qué tiene el foco, si se ve su contorno y si algo lo tapa. */
function leerFoco() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement)
    return null;
  const estilo = getComputedStyle(el);
  const caja = el.getBoundingClientRect();
  const x = Math.min(Math.max(caja.left + caja.width / 2, 0), innerWidth - 1);
  const y = Math.min(Math.max(caja.top + caja.height / 2, 0), innerHeight - 1);
  const encima = document.elementFromPoint(x, y);
  return {
    n: el.dataset.a11y ?? null,
    etiqueta: el.tagName.toLowerCase(),
    nombre: (el.getAttribute("aria-label") || el.innerText || el.tagName)
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60),
    contorno:
      estilo.outlineStyle !== "none" && parseFloat(estilo.outlineWidth) >= 2,
    fuera: caja.bottom <= 0 || caja.top >= innerHeight,
    tapado: !(
      encima &&
      (encima === el || el.contains(encima) || encima.contains(el))
    ),
  };
}

// --- El recorrido -----------------------------------------------------------

const informe = { paradas: [], comprobaciones: [] };
let page;
let pantallaActual = "";

/** Apunta una comprobación. `ok === null`: no se ha podido comprobar. */
function comprobar(criterio, texto, ok, detalle = "") {
  informe.comprobaciones.push({
    pantalla: pantallaActual,
    criterio,
    texto,
    ok,
    detalle,
  });
  const marca = ok === null ? "?" : ok ? "✓" : "✗";
  if (ok !== true)
    console.log(
      `  ${marca} [${criterio}] ${texto}${detalle && ` — ${detalle}`}`,
    );
}

async function asentar() {
  await page.waitForFunction(
    () =>
      !/Cargando|Comprobando…|Guardando…|Fijando…|Cerrando…|Empezando…/.test(
        document.querySelector("main")?.innerText ?? "",
      ),
  );
  // Lo que se anuncia llega a la región aria-live 100 ms después.
  await page.waitForTimeout(250);
}

const esFoco = (localizador) =>
  localizador
    .first()
    .evaluate((el) => el === document.activeElement)
    .catch(() => false);

/** Lleva el foco a un control con Tab, como quien no tiene ratón. */
async function enfocar(localizador, descripcion) {
  await localizador.first().waitFor({ state: "visible" });
  if (await esFoco(localizador)) return;
  const total = await page.evaluate(
    () =>
      document.querySelectorAll("a[href], button, input, select, textarea")
        .length,
  );
  for (let i = 0; i < total + 10; i++) {
    await page.keyboard.press("Tab");
    if (await esFoco(localizador)) return;
  }
  comprobar("3", `Con Tab se llega a «${descripcion}»`, false);
  throw new Error(`Con Tab no se llega a «${descripcion}».`);
}

/** Enfoca con Tab y activa con el teclado. Después, el foco no puede perderse. */
async function pulsar(localizador, descripcion, tecla = "Enter") {
  await enfocar(localizador, descripcion);
  await page.keyboard.press(tecla);
  await asentar();
  const foco = await page.evaluate(leerFoco);
  comprobar("7", `Tras «${descripcion}» el foco no se pierde`, foco !== null);
  return foco;
}

const boton = (nombre) => page.getByRole("button", { name: nombre });
const enlace = (nombre) => page.getByRole("link", { name: nombre });
const titulo = (nombre, nivel) =>
  page.getByRole("heading", { name: nombre, level: nivel });

async function esperarPantalla(nombreH1) {
  await titulo(nombreH1, 1).waitFor();
  await asentar();
}

/** Lo que dicen ahora las regiones aria-live globales. */
async function anuncios() {
  return page.evaluate(() => ({
    educado:
      document.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? "",
    urgente:
      document.querySelector('[aria-live="assertive"]')?.textContent?.trim() ??
      "",
  }));
}

/**
 * Sin cámara, el lector QR lo dice en la pantalla y por la región aria-live.
 * Devuelve lo que pone en la pantalla y si se ha anunciado.
 */
async function avisaSinCamara() {
  const mensaje = page
    .locator("main")
    .getByText(/No se pudo abrir la cámara|Permiso denegado/);
  await mensaje.waitFor();
  await page
    .waitForFunction(
      () =>
        /cámara/i.test(
          document.querySelector('[aria-live="polite"]')?.textContent ?? "",
        ),
      null,
      { timeout: 3000 },
    )
    .catch(() => undefined);
  return {
    texto: ((await mensaje.textContent()) ?? "").trim(),
    anunciado: /cámara/i.test((await anuncios()).educado),
  };
}

/**
 * Al cambiar de pantalla, lo anunciado en la anterior no se queda escrito en
 * las regiones aria-live: quien recorre la nueva con el lector de pantalla lo
 * encontraría al final, como si fuera de ella.
 */
async function sinAnunciosViejos(descripcion) {
  const { educado, urgente } = await anuncios();
  comprobar(
    "15",
    `${descripcion}, no queda escrito lo anunciado en la pantalla anterior`,
    educado === "" && urgente === "",
    educado || urgente,
  );
}

async function focoEnTitulo(nivel, descripcion) {
  const ok = await page.evaluate(
    (n) => document.activeElement?.tagName === `H${n}`,
    nivel,
  );
  comprobar("7", `${descripcion}: el foco va a su título`, ok);
}

/** Una vuelta entera con Tab por la pantalla tal como está. */
async function vueltaConTab() {
  const esperados = await page.evaluate(marcarTabulables);
  const visitados = [];
  let cerrada = esperados.length === 0;
  for (let i = 0; i < esperados.length + 8 && !cerrada; i++) {
    await page.keyboard.press("Tab");
    const foco = await page.evaluate(leerFoco);
    if (!foco) continue;
    if (visitados.length && foco.n !== null && foco.n === visitados[0].n) {
      cerrada = true;
      break;
    }
    visitados.push(foco);
  }
  const numeros = visitados.map((v) => v.n).filter((n) => n !== null);
  const faltan = esperados.filter((_, n) => !numeros.includes(String(n)));
  const giro = numeros.map(Number);
  const desde = giro.indexOf(Math.min(...giro));
  const enOrden = [...giro.slice(desde), ...giro.slice(0, desde)].every(
    (n, i, lista) => i === 0 || n > lista[i - 1],
  );
  return {
    tabulables: esperados.length,
    atrapado: !cerrada,
    faltan,
    enOrden,
    inesperados: visitados.filter((v) => v.n === null).map((v) => v.nombre),
    sinContorno: visitados.filter((v) => !v.contorno).map((v) => v.nombre),
    tapados: visitados.filter((v) => v.tapado || v.fuera).map((v) => v.nombre),
  };
}

/**
 * Audita la pantalla tal como está. `pantalla` es la ruta de la app; `grupo`
 * dice qué tamaño de botón le toca. Con `porRuta`, se acaba de llegar por un
 * cambio de ruta y el foco tiene que estar en el <h1>.
 */
async function parada(nombre, { pantalla, grupo, porRuta = false }) {
  pantallaActual = nombre;
  await asentar();
  console.log(`· ${nombre}`);

  if (porRuta) {
    const enH1 = await page.evaluate(
      () => document.activeElement === document.querySelector("main h1"),
    );
    comprobar("7", "Al cambiar de ruta el foco va al <h1>", enH1);
  }

  const resultado = { nombre, pantalla, grupo, anchos: {} };
  const archivo = nombre.replace(/[^a-z0-9áéíóúñ]+/gi, "-").toLowerCase();

  for (const ancho of ANCHOS) {
    await page.setViewportSize({ width: ancho, height: ALTO[ancho] });
    await page.waitForTimeout(100);
    const medidas = await page.evaluate(inspeccionar, MINIMO[grupo]);
    const datos = { ...medidas };

    if (ancho !== 640) {
      const axe = await new AxeBuilder({ page })
        .options({ rules: REGLAS_DE_MAS })
        .withTags(ETIQUETAS_AXE)
        .analyze();
      datos.axe = axe.violations.map((v) => ({
        regla: v.id,
        impacto: v.impact,
        ayuda: v.help,
        nodos: v.nodes.map((n) => n.target.join(" ")).slice(0, 5),
      }));
      // Lo que axe no sabe decidir se revisa a mano: va al resumen.
      datos.axeSinDecidir = axe.incomplete.map((v) => ({
        regla: v.id,
        nodos: v.nodes.map((n) => ({
          donde: n.target.join(" "),
          texto: n.html.replace(/\s+/g, " ").slice(0, 120),
          porque: (n.any[0]?.message ?? n.failureSummary ?? "").slice(0, 200),
        })),
      }));
      datos.axeReglas = [...axe.passes, ...axe.violations].map((v) => v.id);
      await page.screenshot({
        path: path.join(carpetaCapturas, `${archivo}-${ancho}.png`),
        fullPage: true,
      });
    }
    resultado.anchos[ancho] = datos;

    const graves = (datos.axe ?? []).filter((v) => GRAVES.includes(v.impacto));
    comprobar(
      "16",
      `axe a ${ancho} px: ningún error grave`,
      graves.length === 0,
      graves.map((v) => `${v.regla} (${v.nodos.join(", ")})`).join("; "),
    );
    const leves = (datos.axe ?? []).filter((v) => !GRAVES.includes(v.impacto));
    if (leves.length) {
      comprobar(
        "16",
        `axe a ${ancho} px: sin avisos menores`,
        false,
        leves.map((v) => `${v.regla} (${v.nodos.join(", ")})`).join("; "),
      );
    }
    comprobar(
      "6",
      `A ${ancho} px no hay scroll horizontal ni texto cortado`,
      !datos.scrollHorizontal &&
        !datos.seSalen.length &&
        !datos.cortados.length,
      [...datos.seSalen, ...datos.cortados].join("; "),
    );
    comprobar(
      "9",
      `A ${ancho} px los botones miden ${MINIMO[grupo]} px o más`,
      datos.pequenos.length === 0,
      datos.pequenos
        .map((p) => `«${p.nombre}» ${p.ancho}×${p.alto}`)
        .join("; "),
    );
  }

  const base = resultado.anchos[1280];
  resultado.titulo = base.titulo;
  comprobar("10", "Hay un solo <h1>", base.h1 === 1, `${base.h1}`);
  comprobar("10", 'La página dice lang="es"', base.idioma === "es");
  comprobar(
    "16",
    "No hay ids duplicados",
    base.idsDuplicados.length === 0,
    base.idsDuplicados.join(", "),
  );

  // Espaciado de texto (1.4.12), en el ancho más estrecho.
  await page.setViewportSize({ width: 320, height: ALTO[320] });
  const estilo = await page.addStyleTag({ content: ESPACIADO });
  const espaciado = await page.evaluate(inspeccionar, MINIMO[grupo]);
  await estilo.evaluate((el) => el.remove());
  resultado.espaciado = espaciado;
  comprobar(
    "6",
    "Con el espaciado de texto de WCAG no se corta ni se desborda nada",
    !espaciado.scrollHorizontal &&
      !espaciado.seSalen.length &&
      !espaciado.cortados.length,
    [...espaciado.seSalen, ...espaciado.cortados].join("; "),
  );

  // Teclado: una vuelta entera, en el ancho de escritorio y en el del móvil.
  resultado.teclado = {};
  for (const ancho of [1280, 320]) {
    await page.setViewportSize({ width: ancho, height: ALTO[ancho] });
    const vuelta = await vueltaConTab();
    resultado.teclado[ancho] = vuelta;
    comprobar(
      "3",
      `Teclado a ${ancho} px: Tab llega a los ${vuelta.tabulables} controles y vuelve al primero`,
      !vuelta.atrapado && !vuelta.faltan.length && !vuelta.inesperados.length,
      [
        vuelta.atrapado && "el foco no vuelve al principio",
        vuelta.faltan.length && `no llega a: ${vuelta.faltan.join(", ")}`,
        vuelta.inesperados.length &&
          `foco en: ${vuelta.inesperados.join(", ")}`,
      ]
        .filter(Boolean)
        .join("; "),
    );
    comprobar(
      "7",
      `Teclado a ${ancho} px: el foco sigue el orden de la pantalla`,
      vuelta.enOrden,
    );
    comprobar(
      "7",
      `Teclado a ${ancho} px: el foco se ve en todos los controles`,
      vuelta.sinContorno.length === 0,
      vuelta.sinContorno.join(", "),
    );
    comprobar(
      "7",
      `Teclado a ${ancho} px: nada tapa el control enfocado`,
      vuelta.tapados.length === 0,
      vuelta.tapados.join(", "),
    );
  }
  await page.setViewportSize({ width: 1280, height: ALTO[1280] });

  informe.paradas.push(resultado);
}

// --- Flujo del huésped ------------------------------------------------------

async function flujoHuesped(origen) {
  await page.goto(origen);
  await esperarPantalla("¿Con qué rol entras?");
  await parada("Portada", { pantalla: "/", grupo: "personal", porRuta: true });

  await pulsar(boton("Huésped"), "Huésped");
  await esperarPantalla("Vincula tu estancia");
  await parada("Vincular", {
    pantalla: "/huesped/vincular",
    grupo: "huesped",
    porRuta: true,
  });

  // Un código que no existe: el error.
  const campo = page.getByLabel("Código de estancia");
  await enfocar(campo, "Código de estancia");
  await page.keyboard.type("000000");
  await page.keyboard.press("Enter");
  await page.locator(".error-campo").waitFor();
  await asentar();
  pantallaActual = "Vincular, con error";
  const error = await campo.evaluate((el) => {
    const descrito = (el.getAttribute("aria-describedby") ?? "").split(" ");
    const textos = descrito.map(
      (id) => document.getElementById(id)?.textContent?.trim() ?? "",
    );
    return {
      invalido: el.getAttribute("aria-invalid") === "true",
      unido: textos.length === 2 && textos.every((t) => t.length > 0),
      texto: textos.at(-1),
      valor: el.value,
      conFoco: el === document.activeElement,
      autocompletar: el.autocomplete,
    };
  });
  comprobar(
    "11",
    "El error está unido al campo (aria-describedby y aria-invalid)",
    error.invalido && error.unido,
    error.texto,
  );
  comprobar("11", "El error no borra lo escrito", error.valor === "000000");
  comprobar("11", "El foco vuelve al campo con el error", error.conFoco);
  comprobar(
    "11",
    "El error se anuncia por la región urgente",
    (await anuncios()).urgente.length > 0,
  );
  comprobar(
    "13",
    "El código se puede autocompletar (autocomplete=one-time-code)",
    error.autocompletar === "one-time-code",
  );
  await parada("Vincular, con error", {
    pantalla: "/huesped/vincular",
    grupo: "huesped",
  });

  // El código bueno, pegado y con un espacio en medio.
  await enfocar(campo, "Código de estancia");
  await page.keyboard.press("Control+A");
  let pegado = null;
  try {
    await page.evaluate(
      (texto) => navigator.clipboard.writeText(texto),
      `${CODIGO_DEMO.slice(0, 3)} ${CODIGO_DEMO.slice(3)}`,
    );
    await page.keyboard.press("Control+V");
    pegado = (await campo.inputValue()).replace(/\s/g, "") === CODIGO_DEMO;
  } catch {
    pegado = null;
  }
  pantallaActual = "Vincular";
  comprobar("13", "El código se puede pegar", pegado);
  if (!pegado) {
    await page.keyboard.press("Control+A");
    await page.keyboard.type(CODIGO_DEMO);
  }
  await page.keyboard.press("Enter");
  await esperarPantalla("Privacidad y tus datos");
  await parada("Privacidad, antes de aceptar", {
    pantalla: "/huesped/privacidad",
    grupo: "huesped",
    porRuta: true,
  });

  comprobar(
    "11",
    "Al vincular solo se pide consentimiento, sin borrado ni elección de guardado",
    (await boton("Borrar mis datos ahora").count()) === 0 &&
      (await page.getByRole("radio").count()) === 0,
  );

  await pulsar(boton("Aceptar y continuar"), "Aceptar y continuar");
  await esperarPantalla("Tu habitación");
  await parada("Inicio del huésped, con la pregunta de la voz", {
    pantalla: "/huesped",
    grupo: "huesped",
    porRuta: true,
  });

  await pulsar(boton("Sí, uso lector de pantalla"), "Sí, uso lector");
  pantallaActual = "Inicio del huésped";
  await focoEnTitulo(2, "Al responder a la pregunta de la voz");
  await parada("Inicio del huésped", {
    pantalla: "/huesped",
    grupo: "huesped",
  });

  await pulsar(boton("Escuchar"), "Escuchar");
  const resumen = await page.locator(".resumen").innerText();
  comprobar(
    "15",
    "«Escuchar» dice el estado por la región aria-live",
    (await anuncios()).educado === resumen.trim(),
    resumen,
  );
  await pulsar(boton("Repetir el último aviso"), "Repetir el último aviso");
  comprobar(
    "15",
    "«Repetir el último aviso» lo anuncia",
    (await anuncios()).educado.length > 0,
  );

  // Deshacer lo anotado en el perfil (SPEC-020): con teclado, se oye lo
  // deshecho y, al desaparecer el botón, el foco pasa al título «Avisos».
  await pulsar(
    boton(
      "Deshacer: He anotado el cepillo de dientes a la izquierda del lavabo.",
    ),
    "Deshacer",
  );
  comprobar(
    "15",
    "«Deshacer» anuncia lo deshecho por la región aria-live",
    (await anuncios()).educado ===
      "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.",
    (await anuncios()).educado,
  );
  await focoEnTitulo(2, "Al deshacer un aviso");

  // Sin cámara, el lector QR lo dice y no deja el foco en el aire. Aquí no hay
  // entrada manual, así que no la ofrece.
  await pulsar(boton("Abrir lector QR"), "Abrir lector QR");
  const sinCamara = await avisaSinCamara();
  comprobar(
    "15",
    "Sin cámara, el lector QR lo dice y lo anuncia",
    sinCamara.anunciado,
  );
  comprobar(
    "11",
    "Sin cámara, el lector QR no ofrece una entrada manual que aquí no hay",
    !/entrada manual/i.test(sinCamara.texto),
    sinCamara.texto,
  );

  // El recorrido guiado (SPEC-018), de punta a punta y solo con teclado.
  await pulsar(enlace("Recorrido guiado"), "Recorrido guiado");
  await esperarPantalla("Recorrido guiado");
  await parada("Recorrido guiado: la descripción", {
    pantalla: "/huesped/recorrido",
    grupo: "huesped",
    porRuta: true,
  });
  const descripcion = await page.locator(".texto-paso").innerText();
  comprobar(
    "15",
    "Al abrir el recorrido, dice la descripción de la habitación",
    (await anuncios()).educado === descripcion.trim(),
    descripcion,
  );
  let alFinal = false;
  for (let i = 0; i < 10 && !alFinal; i++) {
    const foco = await pulsar(boton("Siguiente"), "Siguiente");
    const punto = await page.locator(".punto-recorrido h2").innerText();
    alFinal = punto === "Fin del recorrido";
    comprobar(
      "7",
      `En «${punto}», el foco sigue en el botón pulsado`,
      foco?.etiqueta === "button" &&
        (foco.nombre === "Siguiente" || foco.nombre === "Empezar de nuevo"),
      foco?.nombre,
    );
    const { educado, urgente } = await anuncios();
    comprobar(
      "15",
      `«${punto}» se anuncia, sin mover el foco`,
      (educado || urgente).length > 0,
    );
    if ((await page.locator(".atencion").count()) > 0) {
      comprobar(
        "15",
        `«${punto}», con riesgo, va por la región urgente`,
        urgente.length > 0,
      );
    }
    if ((await boton("Abrir lector QR").count()) > 0) {
      await parada(`Recorrido guiado: ${punto}, con zona`, {
        pantalla: "/huesped/recorrido",
        grupo: "huesped",
      });
    }
  }
  comprobar("15", "El recorrido llega a «Fin del recorrido»", alFinal);
  await parada("Recorrido guiado: el final", {
    pantalla: "/huesped/recorrido",
    grupo: "huesped",
  });
  await pulsar(enlace("Volver al inicio"), "Volver al inicio");
  await esperarPantalla("Tu habitación");
  pantallaActual = "Inicio del huésped";

  // El perfil desde casa (SPEC-019), con teclado.
  await pulsar(enlace("Tu perfil"), "Tu perfil");
  await esperarPantalla("Tu perfil");
  await parada("Perfil del huésped", {
    pantalla: "/huesped/perfil",
    grupo: "huesped",
    porRuta: true,
  });
  const anadido = await pulsar(boton("Añadir mando"), "Añadir mando");
  comprobar(
    "7",
    "Al añadir un objeto, el foco va a su título",
    anadido?.etiqueta === "h3" && anadido.nombre === "Mando",
    anadido?.nombre,
  );
  comprobar(
    "15",
    "Al añadir un objeto, anuncia que se ha guardado",
    (await anuncios()).educado === "Has añadido el mando. Guardado.",
    (await anuncios()).educado,
  );
  const zonaMando = page
    .getByRole("article", { name: "Mando" })
    .getByLabel("Dónde lo quieres");
  await enfocar(zonaMando, "Dónde lo quieres");
  await zonaMando.selectOption("mesilla-izquierda");
  await asentar();
  comprobar(
    "15",
    "Al elegir la zona, anuncia «Guardado.» sin mover el foco",
    (await anuncios()).educado === "Guardado." && (await esFoco(zonaMando)),
  );
  await parada("Perfil del huésped, con zona y posición", {
    pantalla: "/huesped/perfil",
    grupo: "huesped",
  });
  await pulsar(enlace("Volver al inicio"), "Volver al inicio");
  await esperarPantalla("Tu habitación");
  pantallaActual = "Inicio del huésped";

  // La casilla de la voz de la app.
  const casilla = page.getByRole("checkbox");
  await pulsar(casilla, "Voz de la app", "Space");
  comprobar(
    "15",
    "Al activar la voz de la app, lo anuncia",
    (await anuncios()).educado === "Voz de la app activada.",
  );
  await page.keyboard.press("Space");

  await pulsar(enlace("Privacidad"), "Privacidad");
  await esperarPantalla("Privacidad y tus datos");
  pantallaActual = "Privacidad, ya aceptada";
  await sinAnunciosViejos("Al pasar del inicio a «Privacidad»");
  await parada("Privacidad, ya aceptada", {
    pantalla: "/huesped/privacidad",
    grupo: "huesped",
    porRuta: true,
  });
  // El diálogo de borrar: entra el foco, no sale, y al cerrar vuelve.
  await pulsar(boton("Borrar mis datos ahora"), "Borrar mis datos ahora");
  await page.locator("dialog[open]").waitFor();
  pantallaActual = "Privacidad, diálogo de borrar";
  comprobar(
    "7",
    "Al abrir el diálogo el foco entra en él, en «Cancelar»",
    await esFoco(boton("Cancelar")),
  );
  await parada("Privacidad, diálogo de borrar", {
    pantalla: "/huesped/privacidad",
    grupo: "huesped",
  });
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "detached" });
  comprobar(
    "7",
    "Al cerrar el diálogo con Escape el foco vuelve a «Borrar mis datos ahora»",
    await esFoco(boton("Borrar mis datos ahora")),
  );

  await pulsar(enlace("Volver a tu habitación"), "Volver a tu habitación");
  await esperarPantalla("Tu habitación");

  // «¿Qué hay aquí?» y «¿Dónde está…?» (SPEC-017).
  await pulsar(enlace("Tus objetos"), "Tus objetos");
  await esperarPantalla("Tus objetos");
  pantallaActual = "Tus objetos";
  await sinAnunciosViejos("Al pasar del inicio a «Tus objetos»");
  await page.locator(".objetos button").first().waitFor();
  await parada("Tus objetos", {
    pantalla: "/huesped/objetos",
    grupo: "huesped",
    porRuta: true,
  });
  await pulsar(boton("Mando"), "Mando");
  comprobar(
    "15",
    "Pulsar un objeto dice dónde está por la región aria-live",
    /^El mando está en /.test((await anuncios()).educado),
    (await anuncios()).educado,
  );
  await pulsar(enlace("Volver a tu habitación"), "Volver a tu habitación");
  await esperarPantalla("Tu habitación");

  // El código no se vuelve a pedir.
  await page.goto(`${origen}huesped/vincular`);
  await esperarPantalla("Tu habitación");
  pantallaActual = "Vincular";
  comprobar(
    "13",
    "Con la estancia vinculada, /huesped/vincular lleva al inicio sin pedir el código",
    new URL(page.url()).pathname === "/huesped",
  );

  // Lo que se le ha dicho al huésped no sigue ahí al cambiar de rol: ni
  // escrito en la región aria-live ni guardado para «Repetir el último aviso».
  pantallaActual = "Inicio del huésped";
  await pulsar(boton("Escuchar"), "Escuchar");
  const dicho = (await anuncios()).educado;
  await pulsar(enlace("Cambiar de rol"), "Cambiar de rol");
  await esperarPantalla("¿Con qué rol entras?");
  pantallaActual = "Portada";
  await sinAnunciosViejos("Al cambiar de rol desde el inicio del huésped");
  await pulsar(boton("Huésped"), "Huésped");
  await esperarPantalla("Tu habitación");
  pantallaActual = "Inicio del huésped";
  await pulsar(boton("Repetir el último aviso"), "Repetir el último aviso");
  const repetido = (await anuncios()).educado;
  comprobar(
    "15",
    "Al volver como huésped, «Repetir el último aviso» no repite lo dicho antes de salir",
    dicho.length > 0 && repetido.length > 0 && repetido !== dicho,
    repetido,
  );
}

// --- Flujo del personal -----------------------------------------------------

/** Captura una zona sin foto: se elige de la lista y se acepta vacía. */
async function capturarVacia(zona) {
  await pulsar(boton(new RegExp(`^${zona}`)), zona);
  await pulsar(boton("Sin foto: añadir a mano"), "Sin foto: añadir a mano");
  await pulsar(boton("Sí, es correcto"), "Sí, es correcto");
}

async function flujoPersonal() {
  const personal = { grupo: "personal" };

  await pulsar(enlace("Cambiar de rol"), "Cambiar de rol");
  await esperarPantalla("¿Con qué rol entras?");
  await pulsar(boton("Limpieza"), "Limpieza");
  await esperarPantalla("Escanea la puerta");
  await parada("Acceso del personal", {
    pantalla: "/personal",
    ...personal,
    porRuta: true,
  });

  // Sin cámara: el lector lo dice y el foco pasa a la entrada manual.
  await pulsar(boton("Abrir lector QR"), "Abrir lector QR");
  const sinCamara = await avisaSinCamara();
  pantallaActual = "Acceso del personal";
  comprobar(
    "15",
    "Sin cámara, el lector QR lo dice y lo anuncia",
    sinCamara.anunciado,
  );
  comprobar(
    "11",
    "Sin cámara, el lector QR ofrece la entrada manual",
    /entrada manual/i.test(sinCamara.texto),
    sinCamara.texto,
  );
  comprobar(
    "3",
    "Sin cámara, el foco pasa a «Escribir el número»",
    await esFoco(titulo("Escribir el número", 2)),
  );

  // El número vacío: el error.
  const numero = page.getByLabel("Número de habitación");
  await enfocar(numero, "Número de habitación");
  await page.keyboard.type("21a");
  await page.keyboard.press("Enter");
  await page.locator(".error-campo").waitFor();
  const error = await numero.evaluate((el) => ({
    invalido: el.getAttribute("aria-invalid") === "true",
    texto:
      document
        .getElementById(el.getAttribute("aria-describedby") ?? "")
        ?.textContent?.trim() ?? "",
    alerta:
      document
        .getElementById(el.getAttribute("aria-describedby") ?? "")
        ?.getAttribute("role") === "alert",
    valor: el.value,
  }));
  pantallaActual = "Acceso del personal, con error";
  comprobar(
    "11",
    "El error está unido al campo, se anuncia y dice cómo arreglarlo",
    error.invalido && error.alerta && /por ejemplo/.test(error.texto),
    error.texto,
  );
  comprobar("11", "El error no borra lo escrito", error.valor === "21a");
  await parada("Acceso del personal, con error", {
    pantalla: "/personal",
    ...personal,
  });

  await enfocar(numero, "Número de habitación");
  await page.keyboard.press("Control+A");
  await page.keyboard.type("214");
  await page.keyboard.press("Enter");
  await esperarPantalla("Habitación 214");
  await parada("Ficha de la habitación", {
    pantalla: "/personal/habitacion/:habitacion",
    ...personal,
    porRuta: true,
  });

  // --- Captura de entrada ---
  const entrada = {
    pantalla: "/personal/intervencion/:id/entrada",
    ...personal,
  };
  await pulsar(boton("Empezar"), "Empezar");
  await esperarPantalla("Captura de entrada");
  await parada("Entrada: elegir la zona", { ...entrada, porRuta: true });

  await pulsar(boton(/^Mesilla derecha/), "Mesilla derecha");
  pantallaActual = "Entrada: la foto";
  await focoEnTitulo(2, "Al elegir la zona");
  await parada("Entrada: la foto", entrada);

  await pulsar(boton("Sin foto: añadir a mano"), "Sin foto: añadir a mano");
  pantallaActual = "Entrada: revisar, sin objetos";
  await focoEnTitulo(2, "Al pasar a revisar");
  await parada("Entrada: revisar, sin objetos", entrada);

  await pulsar(boton("Añadir objeto"), "Añadir objeto");
  pantallaActual = "Entrada: añadir, qué objeto";
  await focoEnTitulo(3, "Al abrir «Añadir objeto»");
  await parada("Entrada: añadir, qué objeto", entrada);

  await pulsar(boton("Mando"), "Mando");
  pantallaActual = "Entrada: añadir, dónde está";
  await focoEnTitulo(3, "Al elegir el objeto");
  await parada("Entrada: añadir, dónde está", entrada);

  await pulsar(page.locator(".rejilla-casillas button"), "la primera casilla");
  pantallaActual = "Entrada: revisar, con un objeto";
  comprobar(
    "15",
    "Al añadir un objeto a mano, lo anuncia",
    /^Añadido/.test((await anuncios()).educado),
  );
  await parada("Entrada: revisar, con un objeto", entrada);

  await pulsar(boton("Aceptar"), "Aceptar");
  comprobar(
    "15",
    "Al aceptar una zona, anuncia que está capturada y cuáles faltan",
    /capturada/.test((await anuncios()).educado),
  );
  for (const zona of ["Mesilla izquierda", "Escritorio", "Lavabo"]) {
    await capturarVacia(zona);
  }
  pantallaActual = "Entrada: todas las zonas capturadas";
  await focoEnTitulo(2, "Al capturar la última zona");
  await parada("Entrada: todas las zonas capturadas", entrada);

  // Repetir una zona: aparece el paso de zona y, al aceptar, desaparece.
  await pulsar(boton("Repetir una zona"), "Repetir una zona");
  await focoEnTitulo(2, "Al pulsar «Repetir una zona»");
  await capturarVacia("Lavabo");
  await focoEnTitulo(2, "Al terminar de repetir una zona");
  await pulsar(boton(/Fijar referencia/), "Fijar referencia");
  pantallaActual = "Entrada: referencia fijada";
  await focoEnTitulo(2, "Al fijar la referencia");
  comprobar(
    "15",
    "Al fijar la referencia, lo anuncia",
    /Referencia fijada/.test((await anuncios()).educado),
  );
  await parada("Entrada: referencia fijada", entrada);

  // --- Captura de salida ---
  const salida = { pantalla: "/personal/intervencion/:id/salida", ...personal };
  await pulsar(
    enlace("Empezar la captura de salida"),
    "Empezar la captura de salida",
  );
  await esperarPantalla("Captura de salida");
  await parada("Salida: checklist por hacer", { ...salida, porRuta: true });

  await capturarVacia("Mesilla derecha");
  pantallaActual = "Salida: checklist con estados";
  comprobar(
    "15",
    "Al capturar una zona en la salida, anuncia el resultado",
    (await anuncios()).educado.length > 0,
    (await anuncios()).educado,
  );
  await capturarVacia("Escritorio");
  await parada("Salida: checklist con estados", salida);

  // --- Confirmaciones y cierre ---
  const cierre = { pantalla: "/personal/intervencion/:id/cierre", ...personal };
  await pulsar(enlace("Ir al cierre"), "Ir al cierre");
  await esperarPantalla("Confirmaciones y cierre");
  await parada("Cierre: por resolver", { ...cierre, porRuta: true });

  // SPEC-021: revisar una zona de paso con foto. La foto y el detector piden
  // un móvil; aquí se recorren la etiqueta y el paso de la foto, y se cancela.
  let fotoPaso = await pulsar(
    boton(/^Revisar con foto/).first(),
    "Revisar con foto",
  );
  comprobar(
    "7",
    "Al revisar un paso con foto, el foco pasa a lo que hay que hacer",
    fotoPaso?.etiqueta === "p",
  );
  await parada("Cierre: etiqueta del paso", cierre);
  fotoPaso = await pulsar(boton("Seguir sin escanear"), "Seguir sin escanear");
  comprobar(
    "7",
    "Al seguir sin escanear, el foco pasa a lo que hay que hacer",
    fotoPaso?.etiqueta === "p",
  );
  await parada("Cierre: foto del paso", cierre);
  await pulsar(boton("Cancelar"), "Cancelar");

  await pulsar(boton(/Habitación revisada/), "Habitación revisada");
  pantallaActual = "Cierre: no se puede cerrar";
  comprobar(
    "15",
    "Si no se puede cerrar, lo anuncia por la región urgente",
    (await anuncios()).urgente.length > 0,
    (await anuncios()).urgente,
  );
  await parada("Cierre: no se puede cerrar", cierre);

  await pulsar(boton(/^Cambio justificado/), "Cambio justificado");
  await parada("Cierre: motivo del cambio", cierre);
  await pulsar(
    page.locator(".grupo-opciones button[aria-expanded]"),
    "un motivo con zona",
  );
  await parada("Cierre: zona nueva", cierre);
  let foco = await pulsar(
    page.locator(".grupo-opciones .grupo-opciones button"),
    "la zona nueva",
  );
  pantallaActual = "Cierre: por resolver";
  comprobar(
    "7",
    "Al justificar un cambio, el foco pasa al ítem resuelto",
    foco?.etiqueta === "li",
  );
  comprobar(
    "15",
    "Al justificar un cambio, lo anuncia",
    (await anuncios()).educado.length > 0,
    (await anuncios()).educado,
  );

  foco = await pulsar(boton(/Hecho/), "Hecho");
  comprobar(
    "7",
    "Al pulsar «Hecho», el foco pasa al ítem resuelto",
    foco?.etiqueta === "li",
  );
  while ((await boton(/Despejado/).count()) > 0) {
    await pulsar(boton(/Despejado/), "Despejado");
  }

  // Queda un importante sin resolver: pide el motivo.
  if ((await page.locator(".motivo-pendiente").count()) > 0) {
    await pulsar(boton(/Habitación revisada/), "Habitación revisada");
    pantallaActual = "Cierre: falta el motivo";
    comprobar(
      "11",
      "Sin motivo, el foco va a la primera pregunta sin responder",
      await esFoco(page.locator(".motivo-pendiente input")),
    );
    comprobar(
      "11",
      "El error del motivo está unido a sus opciones y se anuncia",
      (await page
        .locator(".motivo-pendiente input")
        .first()
        .evaluate(
          (el) =>
            (
              document.getElementById(el.getAttribute("aria-describedby") ?? "")
                ?.textContent ?? ""
            ).trim().length > 0,
        )) && (await anuncios()).urgente.length > 0,
    );
    await parada("Cierre: falta el motivo", cierre);
    await enfocar(page.locator(".motivo-pendiente input"), "el motivo");
    await page.keyboard.press("Space");
  }

  await pulsar(boton(/Habitación revisada/), "Habitación revisada");
  await titulo(/Aviso enviado|aviso/i, 2).waitFor();
  pantallaActual = "Cierre: habitación cerrada";
  await focoEnTitulo(2, "Al cerrar la habitación");
  comprobar(
    "15",
    "Al cerrar, anuncia el aviso que recibe el huésped",
    (await anuncios()).educado.length > 0,
    (await anuncios()).educado,
  );
  await parada("Cierre: habitación cerrada", cierre);

  await pulsar(enlace("Volver a la ficha"), "Volver a la ficha");
  await esperarPantalla("Habitación 214");
}

// --- Mantenimiento (SPEC-022) -----------------------------------------------

/**
 * Lo que mantenimiento tiene de más: elegir las zonas en la ficha y, en el
 * cierre, «Sustituido» y «No disponible» con su nota. Las capturas son las de
 * limpieza, que ya se han recorrido.
 */
async function flujoMantenimiento() {
  const personal = { grupo: "personal" };
  const ficha = { pantalla: "/personal/habitacion/:habitacion", ...personal };
  const cierre = { pantalla: "/personal/intervencion/:id/cierre", ...personal };

  await pulsar(enlace("Cambiar de rol"), "Cambiar de rol");
  await esperarPantalla("¿Con qué rol entras?");
  await pulsar(boton("Mantenimiento"), "Mantenimiento");
  await esperarPantalla("Escanea la puerta");
  await enfocar(
    page.getByLabel("Número de habitación"),
    "Número de habitación",
  );
  await page.keyboard.type("214");
  await page.keyboard.press("Enter");
  await esperarPantalla("Habitación 214");
  await parada("Ficha de mantenimiento: elegir las zonas", ficha);

  // Sin ninguna zona marcada: el error.
  const casillas = page.locator(".elegir-zonas input[type=checkbox]");
  await pulsar(boton("Empezar"), "Empezar");
  pantallaActual = "Ficha de mantenimiento, sin zonas";
  comprobar(
    "11",
    "Sin zonas, el foco va a la primera casilla",
    await esFoco(casillas),
  );
  comprobar(
    "11",
    "El error de las zonas está unido a las casillas, dice cómo arreglarlo y se anuncia",
    (await casillas
      .first()
      .evaluate((el) =>
        /Marca al menos una/.test(
          document.getElementById(el.getAttribute("aria-describedby") ?? "")
            ?.textContent ?? "",
        ),
      )) && (await anuncios()).urgente.length > 0,
  );
  await parada("Ficha de mantenimiento, sin zonas", ficha);

  // Las casillas se marcan con la barra espaciadora.
  await pulsar(
    page.getByRole("checkbox", { name: "Escritorio" }),
    "Escritorio",
    "Space",
  );
  comprobar(
    "11",
    "Al marcar una zona, el error desaparece y la casilla sigue marcada",
    (await page.locator(".elegir-zonas .error-campo").count()) === 0 &&
      (await page.getByRole("checkbox", { name: "Escritorio" }).isChecked()),
  );
  await pulsar(boton("Empezar"), "Empezar");
  await esperarPantalla("Captura de entrada");
  pantallaActual = "Entrada de mantenimiento";
  comprobar(
    "13",
    "La captura de entrada solo ofrece la zona elegida",
    (await boton(/^Escritorio/).count()) === 1 &&
      (await boton(/^Lavabo/).count()) === 0,
  );
  await capturarVacia("Escritorio");
  await pulsar(boton(/Fijar referencia/), "Fijar referencia");
  await pulsar(
    enlace("Empezar la captura de salida"),
    "Empezar la captura de salida",
  );
  await esperarPantalla("Captura de salida");
  await capturarVacia("Escritorio");
  await pulsar(enlace("Ir al cierre"), "Ir al cierre");
  await esperarPantalla("Confirmaciones y cierre");
  await parada("Cierre de mantenimiento: las dos acciones", cierre);

  // «No disponible» abre la nota: un campo con su etiqueta a la vista.
  await pulsar(boton(/^No disponible/), "No disponible");
  const nota = page.getByLabel("Nota para el huésped (opcional)");
  pantallaActual = "Cierre de mantenimiento: la nota";
  comprobar(
    "11",
    "La nota tiene su etiqueta a la vista y una ayuda unida al campo",
    (await nota.count()) === 1 &&
      (await nota.evaluate(
        (el) =>
          (
            document.getElementById(el.getAttribute("aria-describedby") ?? "")
              ?.textContent ?? ""
          ).trim().length > 0,
      )),
  );
  await parada("Cierre de mantenimiento: la nota", cierre);

  await enfocar(nota, "la nota");
  await page.keyboard.type("vuelve mañana");
  await page.keyboard.press("Enter");
  await asentar();
  pantallaActual = "Cierre de mantenimiento: las dos acciones";
  comprobar(
    "7",
    "Al marcar «No disponible», el foco pasa al ítem resuelto",
    (await page.evaluate(leerFoco))?.etiqueta === "li",
  );
  comprobar(
    "15",
    "Al marcar «No disponible», lo anuncia",
    /no disponible/.test((await anuncios()).educado),
    (await anuncios()).educado,
  );
  while ((await boton(/Despejado/).count()) > 0) {
    await pulsar(boton(/Despejado/), "Despejado");
  }
  await pulsar(boton(/Habitación revisada/), "Habitación revisada");
  await titulo(/Aviso enviado|aviso/i, 2).waitFor();
  pantallaActual = "Cierre de mantenimiento: habitación cerrada";
  const aviso = (await page.locator(".aviso-huesped").textContent()) ?? "";
  comprobar(
    "15",
    "El aviso de mantenimiento dice lo que no está disponible, con su nota",
    /^Mantenimiento ha terminado/.test(aviso) &&
      /no está disponible: vuelve mañana\./.test(aviso),
    aviso,
  );
  await parada("Cierre de mantenimiento: habitación cerrada", cierre);

  await pulsar(enlace("Volver a la ficha"), "Volver a la ficha");
  await esperarPantalla("Habitación 214");
}

// --- Lo demás: la entrada desde un QR y la página que no existe --------------

async function otrasPantallas(origen) {
  // Con un rol del personal, el QR de la puerta abre la ficha.
  await page.goto(`${origen}q/214/puerta`);
  await esperarPantalla("Habitación 214");
  pantallaActual = "Entrada desde un QR";
  comprobar(
    "10",
    "El QR de la puerta lleva a una pantalla con título y foco en el <h1>",
    (await page.evaluate(
      () => document.activeElement === document.querySelector("main h1"),
    )) && /Habitación 214/.test(await page.title()),
  );

  await page.goto(`${origen}no-existe`);
  await esperarPantalla("Página no encontrada");
  await parada("No encontrada", {
    pantalla: "*",
    grupo: "personal",
    porRuta: true,
  });
}

// --- Recepción (SPEC-025) ---------------------------------------------------

async function flujoRecepcion(origen) {
  await page.goto(origen);
  await esperarPantalla("¿Con qué rol entras?");
  await pulsar(boton("Recepción"), "Recepción");
  await esperarPantalla("Panel de recepción");
  await page.locator(".gestion-lista").waitFor();
  await parada("Panel de recepción", {
    pantalla: "/gestion",
    grupo: "personal",
    porRuta: true,
  });

  await page.getByLabel("Llegada").fill("2026-12-10");
  await page.getByLabel("Salida").fill("2026-12-12");
  await pulsar(boton("Crear estancia"), "Crear estancia");
  await page.locator(".codigo-grande").waitFor();
  await asentar();
  pantallaActual = "Panel de recepción, estancia creada";
  comprobar(
    "15",
    "Al crear la estancia, el código se anuncia por la región aria-live",
    /Código/.test((await anuncios()).educado),
  );
  await parada("Panel de recepción, estancia creada", {
    pantalla: "/gestion",
    grupo: "personal",
  });
}

// --- Arranque y resumen -----------------------------------------------------

async function salidaYVuelta(origen) {
  await page.goto(`${origen}huesped/checkout`);
  // Los recorridos anteriores pueden haber dejado el móvil desvinculado.
  if (await titulo("Vincula tu estancia", 1).isVisible()) {
    await page.goto(`${origen}huesped/vincular?codigo=214001`);
    await esperarPantalla("Privacidad y tus datos");
    await pulsar(
      boton("Aceptar y continuar"),
      "Aceptar en la estancia de origen",
    );
    await esperarPantalla("Tu habitación");
    await pulsar(enlace("Finalizar mi estancia"), "Check-out desde el inicio");
  }
  await esperarPantalla("Finalizar mi estancia");
  const grupo = { pantalla: "/huesped/checkout", grupo: "huesped" };
  await parada("Check-out", { ...grupo, porRuta: true });
  const borrar = page.getByRole("radio", { name: "Borrar todo" });
  comprobar(
    "11",
    "Borrar todo está marcado al abrir",
    await borrar.isChecked(),
  );
  await enfocar(borrar, "Borrar todo");
  await page.keyboard.press("ArrowDown");
  await pulsar(boton("Revisar y finalizar"), "Revisar la elección");
  await parada("Confirmar el check-out", grupo);
  await pulsar(boton("Guardar perfil y finalizar"), "Guardar y salir");
  await esperarPantalla("Tu código de vinculación");
  const codigo = await page.locator(".codigo-perfil").innerText();
  await focoEnTitulo(1, "Al mostrar el resultado del check-out");
  comprobar(
    "10",
    "El resultado solo muestra el código de vinculación",
    (await page.getByLabel("Código de estancia").count()) === 0,
  );
  const deletreado = await page.locator("main p.solo-lector").innerText();
  comprobar(
    "14",
    "El código se anuncia carácter a carácter",
    deletreado.startsWith("eme. ese. guion. ") &&
      deletreado.split(". ").length === codigo.length &&
      (await anuncios()).educado.endsWith(deletreado),
  );
  await pulsar(
    boton("Volver a escuchar el código"),
    "Repetir el código de vinculación",
  );
  comprobar(
    "14",
    "Se repite el código deletreado",
    (await anuncios()).educado === deletreado,
  );
  await pulsar(
    page.locator(".deletreo-perfil summary"),
    "Leer carácter por carácter",
  );
  const nombres = await page.locator(".deletreo-perfil li").allTextContents();
  comprobar(
    "14",
    "Cada carácter se puede recorrer en un elemento separado",
    nombres.length === codigo.length && nombres.join(". ") + "." === deletreado,
  );
  await parada("Código de vinculación con deletreo abierto", grupo);
  await pulsar(
    boton("Copiar código de vinculación"),
    "Copiar código de vinculación",
  );
  comprobar(
    "14",
    "Se copia el código exacto y se anuncia sin mover el foco",
    (await page.evaluate(() => navigator.clipboard.readText())) === codigo &&
      (await anuncios()).educado === "Código de vinculación copiado." &&
      (await esFoco(boton("Copiar código de vinculación"))),
  );
  await pulsar(enlace("Volver al menú principal"), "Volver al menú principal");
  await esperarPantalla("¿Con qué rol entras?");
  await pulsar(boton("Huésped"), "Huésped");
  await esperarPantalla("Vincula tu estancia");
  await enfocar(
    page.getByLabel("Código de estancia"),
    "Código de la estancia terminada",
  );
  await page.keyboard.type("214001");
  await page.keyboard.press("Enter");
  await page.locator(".error-campo").waitFor();
  comprobar(
    "11",
    "El código caducado muestra el error",
    (await page.locator(".error-campo").innerText()).includes("terminado"),
  );
  await page.keyboard.press("Control+A");
  await page.keyboard.type("214002");
  await page.keyboard.press("Enter");
  await esperarPantalla("Privacidad y tus datos");
  await pulsar(boton("Aceptar y continuar"), "Aceptar en la nueva estancia");
  await esperarPantalla("¿Tienes un código de vinculación?");
  await parada("Cargar perfil en la nueva estancia", {
    pantalla: "/huesped/vincular",
    grupo: "huesped",
  });
  const campo = page.getByLabel("Código de vinculación", { exact: true });
  await enfocar(campo, "Código de vinculación");
  await page.keyboard.type("MS-ERRADO");
  await page.keyboard.press("Enter");
  await page.locator("#error-perfil").waitFor();
  comprobar(
    "11",
    "El código incorrecto se conserva y el campo recibe el foco",
    (await campo.inputValue()) === "MS-ERRADO" && (await esFoco(campo)),
  );
  await page.keyboard.press("Control+A");
  await page.keyboard.type(codigo);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/huesped/objetos");
  await page.goto(`${origen}huesped/checkout`);
  await esperarPantalla("Finalizar mi estancia");
  await pulsar(boton("Revisar y finalizar"), "Revisar el borrado");
  await pulsar(boton("Borrar todo y finalizar"), "Confirmar el borrado");
  await esperarPantalla("Estancia finalizada");
  await focoEnTitulo(1, "Al confirmar el borrado");
  comprobar(
    "11",
    "Al borrar se anuncia el cierre sin mostrar un código",
    (await anuncios()).educado.includes("borrado") &&
      (await page.locator(".codigo-perfil").count()) === 0,
  );
  await pulsar(
    enlace("Volver al menú principal"),
    "Volver al menú principal tras borrar",
  );
  await esperarPantalla("¿Con qué rol entras?");
}

async function abrirNavegador() {
  const canales = process.env.A11Y_NAVEGADOR
    ? [process.env.A11Y_NAVEGADOR]
    : ["msedge", "chrome"];
  const errores = [];
  for (const channel of canales) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch (error) {
      errores.push(`${channel}: ${String(error.message).split("\n")[0]}`);
    }
  }
  throw new Error(
    `No se ha podido abrir ni Edge ni Chrome.\n${errores.join("\n")}`,
  );
}

function resumir() {
  const titulos = new Map();
  for (const p of informe.paradas) {
    if (!titulos.has(p.pantalla)) titulos.set(p.pantalla, p.titulo);
  }
  const repetidos = [...titulos.values()].filter(
    (t, i, lista) => lista.indexOf(t) !== i,
  );
  pantallaActual = "Toda la app";
  comprobar(
    "10",
    `Las ${titulos.size} pantallas tienen un título de documento distinto`,
    repetidos.length === 0,
    repetidos.join(", "),
  );

  const fallos = informe.comprobaciones.filter((c) => c.ok === false);
  const dudas = informe.comprobaciones.filter((c) => c.ok === null);
  const reglas = new Set(
    informe.paradas.flatMap((p) =>
      [1280, 320].flatMap((a) => p.anchos[a].axeReglas),
    ),
  );
  informe.reglasAxe = [...reglas].sort();

  console.log("");
  console.log("Pantalla | axe graves | axe menores | ids | botones | teclado");
  for (const p of informe.paradas) {
    const axe = [1280, 320].flatMap((a) => p.anchos[a].axe);
    const graves = axe.filter((v) => GRAVES.includes(v.impacto)).length;
    const pequenos = Math.max(
      ...ANCHOS.map((a) => p.anchos[a].pequenos.length),
    );
    const teclado = [1280, 320].every((a) => {
      const t = p.teclado[a];
      return (
        !t.atrapado &&
        !t.faltan.length &&
        t.enOrden &&
        !t.sinContorno.length &&
        !t.tapados.length
      );
    });
    console.log(
      `${p.nombre} | ${graves} | ${axe.length - graves} | ${p.anchos[1280].idsDuplicados.length} | ${pequenos ? `${pequenos} pequeños` : "bien"} | ${teclado ? "bien" : "falla"}`,
    );
  }

  // Lo que axe no ha sabido decidir, una vez por elemento: se revisa a mano.
  const sinDecidir = new Map();
  for (const p of informe.paradas) {
    for (const ancho of [1280, 320]) {
      for (const duda of p.anchos[ancho].axeSinDecidir) {
        for (const nodo of duda.nodos) {
          const clave = `${duda.regla} · ${nodo.texto}`;
          if (!sinDecidir.has(clave)) {
            sinDecidir.set(clave, { ...nodo, regla: duda.regla, en: p.nombre });
          }
        }
      }
    }
  }
  informe.sinDecidir = [...sinDecidir.values()];
  if (sinDecidir.size) {
    console.log("");
    console.log("axe no ha sabido decidir (se revisa a mano):");
    for (const d of sinDecidir.values()) {
      console.log(`  ? ${d.regla} · ${d.en} · ${d.texto} — ${d.porque}`);
    }
  }

  console.log("");
  console.log(
    `${informe.paradas.length} paradas, ${informe.comprobaciones.length} comprobaciones y ${reglas.size} reglas de axe distintas.`,
  );
  console.log(`${fallos.length} fallos y ${dudas.length} sin poder comprobar.`);
  // El mismo fallo en varias paradas se dice una vez, con sus paradas.
  const agrupados = new Map();
  for (const f of fallos) {
    const clave = `[${f.criterio}] ${f.texto}${f.detalle && ` — ${f.detalle}`}`;
    agrupados.set(clave, [...(agrupados.get(clave) ?? []), f.pantalla]);
  }
  for (const [clave, pantallas] of agrupados) {
    const donde =
      pantallas.length > 3
        ? `${pantallas.length} paradas`
        : pantallas.join(", ");
    console.log(`  ✗ ${clave} (${donde})`);
  }
  return fallos.length;
}

async function main() {
  await rm(carpeta, { recursive: true, force: true });
  await mkdir(carpetaCapturas, { recursive: true });

  // La build de siempre, pero con el mock: no hace falta la API.
  process.env.VITE_API_MOCK = "1";
  await build({
    root: raiz,
    logLevel: "error",
    build: { outDir: carpetaWeb, emptyOutDir: true },
  });
  const servidor = await preview({
    root: raiz,
    logLevel: "error",
    build: { outDir: carpetaWeb },
    preview: { host: "127.0.0.1", port: 4317 },
  });
  const origen = servidor.resolvedUrls.local[0];

  const navegador = await abrirNavegador();
  let fallos = 1;
  try {
    const contexto = await navegador.newContext({
      viewport: { width: 1280, height: ALTO[1280] },
      locale: "es-ES",
      serviceWorkers: "block",
    });
    await contexto.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: new URL(origen).origin,
    });
    page = await contexto.newPage();
    page.setDefaultTimeout(15000);
    informe.navegador = `${navegador.browserType().name()} ${navegador.version()}`;
    console.log(`Auditando ${origen} con ${informe.navegador}\n`);

    await flujoHuesped(origen);
    await flujoPersonal();
    await flujoMantenimiento();
    await otrasPantallas(origen);
    await flujoRecepcion(origen);
    await salidaYVuelta(origen);
    fallos = resumir();
  } finally {
    await writeFile(
      path.join(carpeta, "resultado.json"),
      JSON.stringify(informe, null, 2),
    );
    await navegador.close();
    await new Promise((cerrado) => servidor.httpServer.close(cerrado));
  }
  console.log(`\nDetalle y capturas: ${path.relative(raiz, carpeta)}`);
  process.exitCode = fallos ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
