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
  /**
   * Si es `false`, la pantalla no tiene otra forma de dar la etiqueta, y el
   * mensaje de cuando la cámara no se abre no promete una entrada manual
   * (SPEC-015).
   */
  entradaManual?: boolean;
  /**
   * El nivel del título «Lector de QR». Por defecto, 2; dentro de una sección
   * con su propio h2 (una zona de paso del cierre, SPEC-021), 3.
   */
  nivelTitulo?: 2 | 3;
}

/** Lo que se dice cuando la cámara no se abre: qué ha pasado y cómo seguir. */
function fraseSinCamara(error: unknown, entradaManual: boolean): string {
  const denegado =
    error instanceof DOMException && error.name === "NotAllowedError";
  if (denegado) {
    return entradaManual
      ? "Permiso denegado. Permite la cámara en los ajustes del sitio o usa la entrada manual."
      : "Permiso denegado. Permite la cámara en los ajustes del sitio.";
  }
  return entradaManual
    ? "No se pudo abrir la cámara. Comprueba que usas HTTPS y que hay una cámara disponible, o usa la entrada manual."
    : "No se pudo abrir la cámara. Comprueba que usas HTTPS y que hay una cámara disponible.";
}

/** Sin nombres a mano, la etiqueta se dice con sus identificadores. */
function describirPorId(etiqueta: EtiquetaQR): string {
  const base = `Habitación ${etiqueta.habitacion}`;
  return etiqueta.tipo === "puerta"
    ? `${base}, puerta`
    : `${base}, ${etiqueta.tipo} ${etiqueta.id.replaceAll("-", " ")}`;
}

/**
 * Un solo AudioContext para toda la app, que no se cierra. Cerrarlo al salir
 * de la pantalla cambia la sesión de audio del iPhone justo cuando VoiceOver
 * empieza a leer la pantalla nueva, y le corta la voz.
 */
let audioCompartido: AudioContext | null = null;

/** Crea o reanuda el audio. Hay que llamarla dentro del toque: iPhone no deja después. */
function desbloquearAudio(): AudioContext | null {
  try {
    if (typeof AudioContext === "undefined") return null;
    // Safari 16.4+: los tonos se mezclan con VoiceOver en vez de quedarse la
    // sesión de audio.
    const sesion = (navigator as { audioSession?: { type: string } })
      .audioSession;
    if (sesion) sesion.type = "ambient";
    audioCompartido ??= new AudioContext();
    void audioCompartido.resume().catch(() => undefined);
    return audioCompartido;
  } catch {
    // El lector también funciona cuando el navegador no habilita audio.
    return null;
  }
}

/** Da un tono y se resuelve cuando ha terminado de sonar (o en el acto, sin audio). */
function tono(
  audio: AudioContext | null,
  frecuencia: number,
  duracion: number,
): Promise<void> {
  if (audio?.state !== "running") return Promise.resolve();
  return new Promise((terminado) => {
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();
    oscilador.frequency.value = frecuencia;
    volumen.gain.value = 0.04;
    oscilador.connect(volumen).connect(audio.destination);
    oscilador.start();
    oscilador.stop(audio.currentTime + duracion);
    // Por si el audio se suspende a medias y onended no llega nunca.
    const seguro = window.setTimeout(terminado, duracion * 1000 + 250);
    oscilador.onended = () => {
      window.clearTimeout(seguro);
      oscilador.disconnect();
      volumen.disconnect();
      terminado();
    };
  });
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
  entradaManual = true,
  nivelTitulo = 2,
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

  // El audio no se cierra al salir: ver audioCompartido.
  useEffect(() => liberarCamara, [liberarCamara]);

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
    audio.current = desbloquearAudio();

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
          const lectura = solicitud.current;
          const sonando = tono(audio.current, 880, 0.18);
          navigator.vibrate?.(100);
          setFase("parado");
          const leida = `Etiqueta leída. ${describir(etiqueta)}.`;
          if (anunciarLectura) mostrar(leida);
          else setMensaje(leida);
          // onLeida espera a que acabe el tono: si cambia de pantalla, el
          // tono no se pisa con lo que VoiceOver empieza a leer allí. Si
          // mientras tanto se sale o se vuelve a abrir el lector, no se llama.
          void sonando.then(() => {
            if (lectura === solicitud.current) onLeida(etiqueta);
          });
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
      mostrar(fraseSinCamara(error, entradaManual));
      onFallo?.();
    }
  }

  return (
    <section>
      {nivelTitulo === 3 ? <h3>Lector de QR</h3> : <h2>Lector de QR</h2>}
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
