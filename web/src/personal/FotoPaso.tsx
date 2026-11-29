// <FotoPaso>: revisar una zona de paso con foto (SPEC-021).
//
// «Revisar con foto» → escanear la etiqueta del paso (o seguir sin escanear)
// → «Hacer foto» → el detector busca silla, maleta, mochila o bolso. La foto
// se analiza en el móvil y no se guarda ni se sube: quien usa el componente
// recibe solo la lista de obstáculos. Si el detector falla, lo dice, y el
// botón «Despejado» de la fila sigue ahí.

import { useEffect, useRef, useState } from "react";

import type {
  ClaseObstaculo,
  Habitacion,
  PasoChecklist,
} from "../contrato/tipos";
import { detectar, ErrorDetector } from "../deteccion";
import { LectorQR } from "../qr/LectorQR";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anunciar } from "../voz/anunciar";
import { capitalizar } from "./captura";
import {
  fraseFalloDetector,
  soloObstaculos,
  validarEtiquetaPaso,
} from "./pasos";

interface Props {
  habitacion: Habitacion;
  paso: PasoChecklist;
  /** Manda el resultado y enseña el checklist que vuelve. */
  onResultado: (obstaculos: ClaseObstaculo[]) => Promise<void>;
}

type Modo = "inicio" | "etiqueta" | "foto" | "analizando";

export function FotoPaso({ habitacion, paso, onResultado }: Props) {
  const [modo, setModo] = useState<Modo>("inicio");
  const [error, setError] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  /** El texto que guía cada paso: el foco va a él cuando el botón pulsado desaparece. */
  const guia = useRef<HTMLParagraphElement>(null);
  /** Al cancelar no hay texto que guíe: el foco vuelve al botón que abre la revisión. */
  const empezar = useRef<HTMLButtonElement>(null);
  const cambiado = useRef(false);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  useEffect(() => {
    if (!cambiado.current) return;
    cambiado.current = false;
    (guia.current ?? empezar.current)?.focus();
  }, [modo, error]);

  function irA(nuevo: Modo, conError: string | null = null) {
    cambiado.current = true;
    setError(conError);
    setModo(nuevo);
  }

  function etiquetaLeida(etiqueta: EtiquetaQR) {
    const resultado = validarEtiquetaPaso(etiqueta, habitacion, paso);
    if (!resultado.valida) {
      cambiado.current = true;
      setError(resultado.motivo);
      anunciar(resultado.motivo);
      return;
    }
    irA("foto");
  }

  function describirEtiqueta(etiqueta: EtiquetaQR): string {
    if (etiqueta.habitacion !== habitacion.id) {
      return `Habitación ${etiqueta.habitacion}`;
    }
    if (etiqueta.tipo === "puerta") return "Puerta";
    if (etiqueta.tipo === "paso") {
      const otro = habitacion.pasos.find((p) => p.id === etiqueta.id);
      return `Zona de paso ${otro?.nombre ?? etiqueta.id.replaceAll("-", " ")}`;
    }
    const zona = habitacion.zonas.find((z) => z.id === etiqueta.id);
    return capitalizar(zona?.nombre ?? etiqueta.id.replaceAll("-", " "));
  }

  function hacerFoto() {
    archivo.current?.click();
  }

  async function analizar(foto: File) {
    irA("analizando");
    anunciar("Analizando la foto…");
    let obstaculos: ClaseObstaculo[];
    try {
      obstaculos = soloObstaculos(await detectar(foto));
    } catch (fallo) {
      if (!vivo.current) return;
      const texto = fraseFalloDetector(
        fallo instanceof ErrorDetector ? fallo.message : null,
      );
      irA("inicio", texto);
      anunciar(texto);
      return;
    }
    await onResultado(obstaculos);
    // Despejado, la fila pierde este componente; con obstáculo, vuelve al inicio.
    if (vivo.current) setModo("inicio");
  }

  const conObstaculo = paso.estado === "obstaculo";

  return (
    <div className="foto-paso">
      {/* La cámara del sistema: lo más fiable en iPhone y Android. */}
      <input
        ref={archivo}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        tabIndex={-1}
        onChange={(evento) => {
          const foto = evento.target.files?.[0];
          evento.target.value = "";
          if (foto) void analizar(foto);
        }}
      />

      {modo === "inicio" && (
        <>
          {error && (
            <p ref={guia} tabIndex={-1} className="mensaje error-campo">
              <span aria-hidden="true">⚠️ </span>
              {error}
            </p>
          )}
          <div className="acciones">
            {conObstaculo ? (
              <button
                type="button"
                className="boton-secundario"
                ref={empezar}
                onClick={hacerFoto}
              >
                <span aria-hidden="true">📷</span> Repetir la foto
                <span className="solo-lector">: paso {paso.nombre}</span>
              </button>
            ) : (
              <button
                type="button"
                className="boton-secundario"
                ref={empezar}
                onClick={() => irA("etiqueta")}
              >
                <span aria-hidden="true">📷</span> Revisar con foto
                <span className="solo-lector">: paso {paso.nombre}</span>
              </button>
            )}
          </div>
        </>
      )}

      {modo === "etiqueta" && (
        <>
          <p ref={guia} tabIndex={-1}>
            Escanea la etiqueta del paso {paso.nombre}.
          </p>
          <LectorQR
            onLeida={etiquetaLeida}
            describir={describirEtiqueta}
            nivelTitulo={3}
          />
          {error && (
            <p className="mensaje error-campo">
              <span aria-hidden="true">⚠️ </span>
              {error}
            </p>
          )}
          <div className="acciones">
            <button
              type="button"
              className="boton-secundario"
              onClick={() => irA("foto")}
            >
              Seguir sin escanear
            </button>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => irA("inicio")}
            >
              Cancelar
            </button>
          </div>
        </>
      )}

      {modo === "foto" && (
        <>
          <p ref={guia} tabIndex={-1}>
            Foto del paso {paso.nombre}: encuadra solo el suelo del camino.
          </p>
          <div className="acciones">
            <button type="button" onClick={hacerFoto}>
              <span aria-hidden="true">📷</span> Hacer foto
            </button>
            <button
              type="button"
              className="boton-secundario"
              onClick={() => irA("inicio")}
            >
              Cancelar
            </button>
          </div>
        </>
      )}

      {modo === "analizando" && (
        <p ref={guia} tabIndex={-1} aria-busy="true">
          <span aria-hidden="true">⏳ </span>
          Analizando la foto…
        </p>
      )}
    </div>
  );
}
