import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Pantalla } from "../comun/Pantalla";
import type { Posicion } from "../contrato/tipos";
import {
  cargarDetector,
  detectarConCajas,
  UMBRAL_POR_DEFECTO,
  type ClaseDetectable,
  type DeteccionConCaja,
} from "../deteccion";
import { anunciar } from "../voz/anunciar";
import "./BancoDetector.css";

// Banco de pruebas del detector (SPEC-007): hacer o subir fotos, ver las cajas,
// la lista de detecciones con su posición en palabras y lo que ha tardado.
// Es una página para el equipo, no para el huésped: por eso escribe aquí la
// posición en palabras en vez de pedirla al servidor.

const NOMBRES: Record<ClaseDetectable, string> = {
  mando: "Mando",
  telefono: "Teléfono",
  botella: "Botella",
  vaso: "Vaso",
  cepillo: "Cepillo de dientes",
  libro: "Libro",
  silla: "Silla",
  maleta: "Maleta",
  mochila: "Mochila",
  bolso: "Bolso",
};

const OBSTACULOS = new Set<ClaseDetectable>([
  "silla",
  "maleta",
  "mochila",
  "bolso",
]);

/** La tabla del contrato, §4. */
const POSICIONES: Record<
  Posicion["fondo"],
  Record<Posicion["lateral"], string>
> = {
  detras: {
    izquierda: "detrás a la izquierda",
    centro: "detrás, en el centro",
    derecha: "detrás a la derecha",
  },
  centro: {
    izquierda: "a la izquierda",
    centro: "en el centro",
    derecha: "a la derecha",
  },
  delante: {
    izquierda: "delante a la izquierda",
    centro: "delante, en el centro",
    derecha: "delante a la derecha",
  },
};

const UMBRAL_MIN = 0.05;
const UMBRAL_MAX = 0.95;
const ERROR_UMBRAL = "Escribe un número entre 0,05 y 0,95, por ejemplo 0,35.";

const decimal = (valor: number, cifras: number) =>
  valor.toLocaleString("es", { maximumFractionDigits: cifras });

function formatoTiempo(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${decimal(ms / 1000, 1)} s`;
}

function leerUmbral(texto: string): number | null {
  const valor = Number(texto.trim().replace(",", "."));
  if (texto.trim() === "" || !Number.isFinite(valor)) return null;
  return valor >= UMBRAL_MIN && valor <= UMBRAL_MAX ? valor : null;
}

const plural = (n: number, una: string, varias: string) =>
  `${n} ${n === 1 ? una : varias}`;

type EstadoDetector =
  | { tipo: "sin_cargar" }
  | { tipo: "cargando" }
  | { tipo: "listo"; ms: number }
  | { tipo: "error"; mensaje: string };

interface Resultado {
  id: number;
  nombre: string;
  url: string;
  estado: "pendiente" | "analizando" | "hecho" | "error";
  detecciones: DeteccionConCaja[];
  ms: number | null;
  error: string | null;
}

function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : "Ha fallado algo inesperado.";
}

export function BancoDetector() {
  const [estado, setEstado] = useState<EstadoDetector>({ tipo: "sin_cargar" });
  const [umbralTexto, setUmbralTexto] = useState(
    decimal(UMBRAL_POR_DEFECTO, 2),
  );
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [analizando, setAnalizando] = useState(false);
  const [resumen, setResumen] = useState("Todavía no hay fotos analizadas.");

  const entradaCamara = useRef<HTMLInputElement>(null);
  const entradaArchivos = useRef<HTMLInputElement>(null);
  const campoUmbral = useRef<HTMLInputElement>(null);
  const estadoDetector = useRef<HTMLParagraphElement>(null);
  const fotos = useRef<File[]>([]);
  const urls = useRef<string[]>([]);
  const ocupado = useRef(false);
  const siguienteId = useRef(0);

  const umbral = leerUmbral(umbralTexto);

  useEffect(() => {
    return () => urls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  async function asegurarDetector(): Promise<boolean> {
    if (estado.tipo === "listo") return true;
    setEstado({ tipo: "cargando" });
    const inicio = performance.now();
    try {
      await cargarDetector();
      const ms = performance.now() - inicio;
      setEstado({ tipo: "listo", ms });
      anunciar(`Detector listo. Ha tardado ${formatoTiempo(ms)} en cargar.`);
      return true;
    } catch (error) {
      // cargarDetector ya lo ha anunciado.
      setEstado({ tipo: "error", mensaje: mensajeDe(error) });
      return false;
    }
  }

  async function cargar() {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      // Si carga, el botón desaparece: el foco pasa al estado, que lo cuenta.
      if (await asegurarDetector()) estadoDetector.current?.focus();
    } finally {
      ocupado.current = false;
    }
  }

  function actualizar(id: number, cambios: Partial<Resultado>) {
    setResultados((actuales) =>
      actuales.map((r) => (r.id === id ? { ...r, ...cambios } : r)),
    );
  }

  async function analizar(archivos: File[]) {
    if (ocupado.current || archivos.length === 0) return;
    if (umbral === null) {
      anunciar(ERROR_UMBRAL);
      campoUmbral.current?.focus();
      return;
    }
    ocupado.current = true;
    setAnalizando(true);

    urls.current.forEach((url) => URL.revokeObjectURL(url));
    const nuevos: Resultado[] = archivos.map((archivo) => ({
      id: siguienteId.current++,
      nombre: archivo.name || "Foto de la cámara",
      url: URL.createObjectURL(archivo),
      estado: "pendiente",
      detecciones: [],
      ms: null,
      error: null,
    }));
    urls.current = nuevos.map((r) => r.url);
    setResultados(nuevos);
    setResumen(`Analizando ${plural(archivos.length, "foto", "fotos")}…`);

    try {
      if (!(await asegurarDetector())) {
        setResumen("No se han analizado las fotos: el detector no ha cargado.");
        return;
      }
      let total = 0;
      let ultimas: DeteccionConCaja[] = [];
      for (const [i, archivo] of archivos.entries()) {
        const { id } = nuevos[i];
        actualizar(id, { estado: "analizando" });
        const inicio = performance.now();
        try {
          ultimas = await detectarConCajas(archivo, { umbral });
          total += ultimas.length;
          actualizar(id, {
            estado: "hecho",
            detecciones: ultimas,
            ms: performance.now() - inicio,
          });
        } catch (error) {
          actualizar(id, { estado: "error", error: mensajeDe(error) });
        }
      }
      const texto =
        archivos.length === 1
          ? ultimas.length === 0
            ? "Foto analizada. No se ha detectado ninguno de nuestros objetos."
            : `Foto analizada: ${plural(ultimas.length, "detección", "detecciones")}. ${ultimas
                .map((d) => NOMBRES[d.clase])
                .join(", ")}.`
          : `Análisis terminado: ${plural(archivos.length, "foto", "fotos")} y ${plural(total, "detección", "detecciones")}.`;
      setResumen(texto);
      anunciar(texto);
    } finally {
      ocupado.current = false;
      setAnalizando(false);
    }
  }

  function alElegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(evento.target.files ?? []);
    evento.target.value = ""; // para poder elegir otra vez la misma foto
    fotos.current = archivos;
    void analizar(archivos);
  }

  const textoEstado = {
    sin_cargar:
      "Sin cargar. Se carga al analizar la primera foto, o ahora con el botón.",
    cargando: "Cargando el detector…",
    listo:
      estado.tipo === "listo"
        ? `Listo. Ha tardado ${formatoTiempo(estado.ms)} en cargar.`
        : "",
    error: estado.tipo === "error" ? estado.mensaje : "",
  }[estado.tipo];

  return (
    <Pantalla titulo="Banco de pruebas: detector">
      <p>
        Las fotos se analizan en este dispositivo y no se envían a ningún sitio.
      </p>

      <section aria-labelledby="titulo-detector">
        <h2 id="titulo-detector">Detector</h2>
        <p id="estado-detector" ref={estadoDetector} tabIndex={-1}>
          {textoEstado}
        </p>
        {estado.tipo !== "listo" && (
          <button
            type="button"
            aria-describedby="estado-detector"
            aria-disabled={estado.tipo === "cargando" || analizando}
            onClick={() => void cargar()}
          >
            {estado.tipo === "error"
              ? "Volver a intentarlo"
              : "Cargar el detector"}
          </button>
        )}
      </section>

      <section aria-labelledby="titulo-fotos">
        <h2 id="titulo-fotos">Fotos</h2>
        <div className="detector-campo">
          <label htmlFor="umbral">Umbral de confianza</label>
          <input
            ref={campoUmbral}
            id="umbral"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={umbralTexto}
            aria-invalid={umbral === null}
            aria-describedby={
              umbral === null ? "ayuda-umbral error-umbral" : "ayuda-umbral"
            }
            onChange={(e) => setUmbralTexto(e.target.value)}
          />
          <p id="ayuda-umbral" className="detector-ayuda">
            De 0,05 a 0,95. Por defecto, {decimal(UMBRAL_POR_DEFECTO, 2)}. Se
            aplica a las fotos que analices después.
          </p>
          {umbral === null && (
            <p id="error-umbral" className="detector-error">
              <span aria-hidden="true">⚠ </span>
              {ERROR_UMBRAL}
            </p>
          )}
        </div>

        <div className="detector-botones">
          <button
            type="button"
            aria-disabled={analizando}
            onClick={() => !ocupado.current && entradaCamara.current?.click()}
          >
            Hacer foto
          </button>
          <button
            type="button"
            className="boton-secundario"
            aria-disabled={analizando}
            onClick={() => !ocupado.current && entradaArchivos.current?.click()}
          >
            Subir fotos
          </button>
          {resultados.length > 0 && (
            <button
              type="button"
              className="boton-secundario"
              aria-disabled={analizando}
              onClick={() => void analizar(fotos.current)}
            >
              Volver a analizar con este umbral
            </button>
          )}
        </div>
        <input
          ref={entradaCamara}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Hacer foto"
          hidden
          onChange={alElegir}
        />
        <input
          ref={entradaArchivos}
          type="file"
          accept="image/*"
          multiple
          aria-label="Subir fotos"
          hidden
          onChange={alElegir}
        />
      </section>

      <section aria-labelledby="titulo-resultados">
        <h2 id="titulo-resultados">Resultados</h2>
        <p>{resumen}</p>
        {resultados.map((r) => (
          <ResultadoFoto key={r.id} resultado={r} />
        ))}
      </section>
    </Pantalla>
  );
}

function ResultadoFoto({ resultado: r }: { resultado: Resultado }) {
  const estado = {
    pendiente: "En espera.",
    analizando: "Analizando…",
    hecho:
      r.ms === null
        ? ""
        : `${plural(r.detecciones.length, "detección", "detecciones")} en ${formatoTiempo(r.ms)}.`,
    error: r.error ?? "",
  }[r.estado];

  return (
    <article className="detector-resultado" aria-labelledby={`foto-${r.id}`}>
      <h3 id={`foto-${r.id}`}>{r.nombre}</h3>
      <p className={r.estado === "error" ? "detector-error" : undefined}>
        {r.estado === "error" && <span aria-hidden="true">⚠ </span>}
        {estado}
      </p>
      <figure className="detector-foto">
        <div className="detector-lienzo">
          <img
            src={r.url}
            alt={`Foto ${r.nombre}. Lo detectado está en la lista de debajo.`}
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true">
            {r.detecciones.map((d, i) => (
              <div
                key={i}
                className={`detector-caja${d.caja.y < 0.08 ? " detector-caja-arriba" : ""}`}
                style={{
                  left: `${d.caja.x * 100}%`,
                  top: `${d.caja.y * 100}%`,
                  width: `${d.caja.ancho * 100}%`,
                  height: `${d.caja.alto * 100}%`,
                }}
              >
                <span>
                  {i + 1}. {NOMBRES[d.clase]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </figure>
      {r.estado === "hecho" &&
        (r.detecciones.length === 0 ? (
          <p>No se ha detectado ninguno de nuestros objetos.</p>
        ) : (
          <ol className="detector-lista">
            {r.detecciones.map((d, i) => (
              <li key={i}>
                <strong>{NOMBRES[d.clase]}</strong>
                {OBSTACULOS.has(d.clase) && " (obstáculo)"}:{" "}
                {POSICIONES[d.posicion.fondo][d.posicion.lateral]}. Confianza{" "}
                {Math.round(d.confianza * 100)} %. Centro en x ={" "}
                {decimal(d.cx, 2)}, y = {decimal(d.cy, 2)}.
              </li>
            ))}
          </ol>
        ))}
    </article>
  );
}
