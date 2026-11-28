import { useCallback, useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";

import { anunciar } from "../voz/anunciar";
import { parsearEtiqueta, type EtiquetaQR } from "./parsearEtiqueta";

interface Props {
  onLeida: (etiqueta: EtiquetaQR) => void;
  onFallo?: () => void;
  /** Cómo nombrar la etiqueta en el anuncio, p. ej. con los nombres de la habitación. */
  describir?: (etiqueta: EtiquetaQR) => string;
  /**
   * Si es `false`, la lectura no se anuncia: suenan el tono y la vibración, y
   * nada más. Para quien cambia de pantalla al leer, porque al mover el foco
   * VoiceOver corta el anuncio. La pantalla nueva tiene que decirlo ella.
   */
  anunciarLectura?: boolean;
}

/** Sin nombres a mano, la etiqueta se dice con sus identificadores. */
function describirPorId(etiqueta: EtiquetaQR): string {
  const base = `Habitación ${etiqueta.habitacion}`;
  return etiqueta.tipo === "puerta"
    ? `${base}, puerta`
    : `${base}, ${etiqueta.tipo} ${etiqueta.id.replaceAll("-", " ")}`;
}

function tono(
  audio: AudioContext | null,
  frecuencia: number,
  duracion: number,
) {
  if (audio?.state !== "running") return;
  const oscilador = audio.createOscillator();
  const volumen = audio.createGain();
  oscilador.frequency.value = frecuencia;
  volumen.gain.value = 0.04;
  oscilador.connect(volumen).connect(audio.destination);
  oscilador.start();
  oscilador.stop(audio.currentTime + duracion);
  oscilador.onended = () => {
    oscilador.disconnect();
    volumen.disconnect();
  };
}

/** El permiso de cámara, si el navegador deja consultarlo. */
async function permisoCamara(): Promise<PermissionState | null> {
  try {
    const estado = await navigator.permissions?.query({
      name: "camera" as PermissionName,
    });
    return estado?.state ?? null;
  } catch {
    return null;
  }
}

export function LectorQR({
  onLeida,
  onFallo,
  describir = describirPorId,
  anunciarLectura = true,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const flujo = useRef<MediaStream | null>(null);
  const escaner = useRef<IScannerControls | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const pulso = useRef<number | undefined>(undefined);
  const solicitud = useRef(0);
  const [vista, setVista] = useState(0);
  const [fase, setFase] = useState<"parado" | "permiso" | "leyendo">("parado");
  const [mensaje, setMensaje] = useState("Lector apagado.");

  const liberarCamara = useCallback(() => {
    solicitud.current += 1;
    window.clearInterval(pulso.current);
    escaner.current?.stop();
    escaner.current = null;
    flujo.current?.getTracks().forEach((pista) => pista.stop());
    flujo.current = null;
  }, []);

  useEffect(() => {
    return () => {
      liberarCamara();
      if (audio.current) void audio.current.close().catch(() => undefined);
    };
  }, [liberarCamara]);

  function mostrar(texto: string) {
    setMensaje(texto);
    anunciar(texto);
  }

  async function iniciar() {
    const id = ++solicitud.current;
    setVista(id);
    setFase("permiso");
    setMensaje("Abriendo la cámara.");
    // El audio se desbloquea aquí, aún dentro del toque y antes de cualquier
    // await: iPhone no deja hacerlo después.
    try {
      if (typeof AudioContext !== "undefined") {
        audio.current ??= new AudioContext();
        void audio.current.resume().catch(() => undefined);
      }
    } catch {
      // El lector también funciona cuando el navegador no habilita audio.
    }

    // Solo se anuncia la espera si el navegador va a preguntar de verdad.
    // Si no deja consultar el permiso, se anuncia cuando la cámara tarda.
    let avisoPermiso: number | undefined;
    const permiso = await permisoCamara();
    if (id !== solicitud.current) return;
    if (permiso === "prompt") {
      mostrar("Esperando permiso de cámara.");
    } else if (permiso === null) {
      avisoPermiso = window.setTimeout(() => {
        if (id === solicitud.current) mostrar("Esperando permiso de cámara.");
      }, 600);
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException("Cámara no disponible", "NotSupportedError");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      window.clearTimeout(avisoPermiso);
      if (id !== solicitud.current || !video.current) {
        stream.getTracks().forEach((pista) => pista.stop());
        return;
      }
      flujo.current = stream;
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (id !== solicitud.current || !video.current) return;
      const lector = new BrowserQRCodeReader(undefined, {
        delayBetweenScanAttempts: 120,
      });
      const controles = await lector.decodeFromStream(
        stream,
        video.current,
        (resultado, _, controlesLectura) => {
          if (!resultado || id !== solicitud.current) return;
          const etiqueta = parsearEtiqueta(resultado.getText());
          if (!etiqueta) return;
          escaner.current = controlesLectura;
          liberarCamara();
          tono(audio.current, 880, 0.18);
          navigator.vibrate?.(100);
          setFase("parado");
          const leida = `Etiqueta leída. ${describir(etiqueta)}.`;
          if (anunciarLectura) mostrar(leida);
          else setMensaje(leida);
          onLeida(etiqueta);
        },
      );
      if (id !== solicitud.current) {
        controles.stop();
        return;
      }
      escaner.current = controles;
      setFase("leyendo");
      mostrar("Buscando etiqueta QR.");
      tono(audio.current, 440, 0.07);
      pulso.current = window.setInterval(
        () => tono(audio.current, 440, 0.07),
        1500,
      );
    } catch (error) {
      window.clearTimeout(avisoPermiso);
      if (id !== solicitud.current) return;
      liberarCamara();
      setFase("parado");
      mostrar(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Permiso denegado. Permite la cámara en los ajustes del sitio o usa la entrada manual."
          : "No se pudo abrir la cámara. Comprueba que usas HTTPS y que hay una cámara disponible, o usa la entrada manual.",
      );
      onFallo?.();
    }
  }

  return (
    <section>
      <h2>Lector de QR</h2>
      {/* El estado se anuncia por la región aria-live. No va como descripción
          del botón: VoiceOver lo releería al cambiar el botón y pisaría el
          anuncio. */}
      <p>{mensaje}</p>
      <button
        type="button"
        onClick={() => {
          if (fase === "parado") {
            void iniciar();
          } else {
            liberarCamara();
            setFase("parado");
            mostrar("Lector apagado.");
          }
        }}
      >
        {fase === "parado" ? "Abrir lector QR" : "Detener lector QR"}
      </button>
      {/* La vista previa solo sirve para encuadrar mirando: el lector de
          pantalla la salta y su alto está limitado para que lo que va debajo
          siga a mano. El estado se lee en el texto de arriba. */}
      <video
        key={vista}
        ref={video}
        className="lector-video"
        aria-hidden="true"
        disablePictureInPicture
        hidden={fase === "parado"}
        autoPlay
        muted
        playsInline
      />
    </section>
  );
}
