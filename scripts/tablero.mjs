#!/usr/bin/env node
// Tablero de specs: qué está hecho, qué tiene alguien y qué se puede coger ya.
//
//   node scripts/tablero.mjs            todas las specs
//   node scripts/tablero.mjs --libres   solo las que se pueden coger ahora
//   node scripts/tablero.mjs --sin-red  no hace `git fetch` ni consulta los PR
//
// Una spec está «en curso» cuando existe una rama spec/NNN-… (local o en origin).
// Está «hecha» cuando su archivo lo dice en origin/develop.

import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const dirSpecs = join(raiz, "specs");
const opciones = new Set(process.argv.slice(2));
const sinRed = opciones.has("--sin-red");
const soloLibres = opciones.has("--libres");

function ejecutar(comando, args) {
  try {
    return execFileSync(comando, args, {
      cwd: raiz,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function leerFrontmatter(texto) {
  const bloque = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!bloque) return null;
  const datos = {};
  for (const linea of bloque[1].split(/\r?\n/)) {
    const corte = linea.indexOf(":");
    if (corte < 0) continue;
    const clave = linea.slice(0, corte).trim();
    const valor = linea.slice(corte + 1).trim();
    datos[clave] =
      valor.startsWith("[") && valor.endsWith("]")
        ? valor.slice(1, -1).split(",").map((v) => v.trim()).filter(Boolean)
        : valor.replace(/^"(.*)"$/, "$1");
  }
  return datos;
}

const numero = (id) => String(id).replace(/\D/g, "").padStart(3, "0");
const estaHecha = (datos) => String(datos?.estado ?? "").toLowerCase().startsWith("hecha");

// --- Specs del árbol de trabajo ---

const specs = readdirSync(dirSpecs)
  .filter((archivo) => /^\d{3}-.*\.md$/.test(archivo))
  .sort()
  .map((archivo) => ({ archivo, ...leerFrontmatter(readFileSync(join(dirSpecs, archivo), "utf8")) }))
  .filter((spec) => spec.id);

// --- Qué dice develop y qué ramas hay ---

if (!sinRed) ejecutar("git", ["fetch", "--quiet", "--prune", "origin"]);

const ramaIntegracion = "origin/develop";
if (!ejecutar("git", ["rev-parse", "--verify", ramaIntegracion])) {
  console.error("No está disponible origin/develop. Ejecuta git fetch origin y vuelve a probar.");
  process.exit(1);
}

const specsEnDevelop = new Map();
for (const spec of specs) {
  const enDevelop = ejecutar("git", ["show", `${ramaIntegracion}:specs/${spec.archivo}`]);
  if (enDevelop) specsEnDevelop.set(numero(spec.id), leerFrontmatter(enDevelop));
}

const ramas = new Map(); // "007" -> { ref, nombre }
const listado = ejecutar("git", ["for-each-ref", "--format=%(refname:short)", "refs/heads/spec", "refs/remotes/origin/spec"]);
for (const ref of (listado ?? "").split(/\r?\n/).filter(Boolean)) {
  const nombre = ref.replace(/^origin\//, "");
  const coincide = nombre.match(/^spec\/(\d{3})-/);
  if (!coincide) continue;
  // La rama remota manda sobre la local: es la que ven los demás.
  if (!ramas.has(coincide[1]) || ref.startsWith("origin/")) ramas.set(coincide[1], { ref, nombre });
}

const prs = new Map(); // "spec/007-…" -> { number, isDraft }
if (!sinRed) {
  const salida = ejecutar("gh", ["pr", "list", "--state", "open", "--base", "develop", "--limit", "100", "--json", "number,headRefName,isDraft"]);
  if (salida) for (const pr of JSON.parse(salida)) prs.set(pr.headRefName, pr);
}

// --- Estado de cada spec ---

const hecha = (id) => estaHecha(specsEnDevelop.get(numero(id)));

for (const spec of specs) {
  const n = numero(spec.id);
  const rama = ramas.get(n);
  const integrada = specsEnDevelop.get(n);
  spec.quien = "—";
  spec.detalle = "";

  if (hecha(spec.id)) {
    spec.situacion = "hecha";
    spec.quien = integrada?.owner ?? "—";
  } else if (rama || integrada?.estado === "en curso" || spec.estado === "en curso") {
    spec.situacion = "en curso";
    const enRama = rama && leerFrontmatter(ejecutar("git", ["show", `${rama.ref}:specs/${spec.archivo}`]) ?? "");
    const autor = rama && ejecutar("git", ["log", "-1", "--format=%an", rama.ref]);
    const owner = enRama?.owner && enRama.owner !== "—" ? enRama.owner : integrada?.owner ?? spec.owner;
    spec.quien = owner && owner !== "—" ? owner : autor || "—";
    const pr = rama && prs.get(rama.nombre);
    spec.detalle = pr ? `PR #${pr.number}${pr.isDraft ? " (borrador)" : " (para revisar)"}` : rama ? rama.nombre : "";
  } else {
    const faltan = (spec.depende_de ?? []).filter((dep) => !hecha(dep));
    if (faltan.length) {
      spec.situacion = "bloqueada";
      spec.detalle = `espera a ${faltan.map(numero).join(", ")}`;
    } else {
      spec.situacion = "libre";
      if (spec.estado === "borrador") spec.detalle = "borrador: hay que detallarla antes";
    }
  }
}

// --- Salida ---

const NOMBRES = { P0: "P0 · imprescindible", P1: "P1 · muy recomendable", P2: "P2 · extra" };
const horas = (lista) => lista.reduce((suma, spec) => suma + (parseFloat(spec.estimacion) || 0), 0);
const visibles = soloLibres ? specs.filter((spec) => spec.situacion === "libre") : specs;

if (soloLibres && visibles.length === 0) console.log("No hay ninguna spec libre ahora mismo.");

for (const prioridad of ["P0", "P1", "P2"]) {
  const grupo = visibles.filter((spec) => spec.prioridad === prioridad);
  if (!grupo.length) continue;
  console.log(`\n${NOMBRES[prioridad]}`);
  for (const spec of grupo) {
    console.log(
      [
        " ",
        numero(spec.id),
        spec.situacion.padEnd(10),
        String(spec.quien).padEnd(8),
        String(spec.estimacion ?? "").padEnd(5),
        String(spec.area ?? "").padEnd(13),
        spec.titulo + (spec.detalle ? `  [${spec.detalle}]` : ""),
      ].join(" "),
    );
  }
}

const cuenta = (situacion) => specs.filter((spec) => spec.situacion === situacion).length;
const p0 = specs.filter((spec) => spec.prioridad === "P0");
const p0Pendientes = p0.filter((spec) => spec.situacion !== "hecha");
console.log(
  `\n${cuenta("hecha")} hechas · ${cuenta("en curso")} en curso · ${cuenta("libre")} libres · ${cuenta("bloqueada")} bloqueadas`,
);
console.log(`P0: ${p0.length - p0Pendientes.length} de ${p0.length} hechas; quedan unas ${horas(p0Pendientes)} h estimadas`);
