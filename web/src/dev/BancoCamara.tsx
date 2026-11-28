import { useEffect, useRef, useState } from "react";
import { api } from "../api/cliente";
import { Pantalla } from "../comun/Pantalla";
import { anunciar } from "../voz/anunciar";

function mensajeErrorCamara(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "Permiso denegado. Permite la cámara en los ajustes del sitio y vuelve a intentarlo.";
    }
    if (error.name === "NotFoundError") {
      return "No se encontró una cámara. Conecta una o prueba con otro dispositivo.";
    }
  }
  return "No se pudo iniciar la cámara. Cierra otras aplicaciones que la usen y vuelve a intentarlo.";
}

export function BancoCamara() {
  const video = useRef<HTMLVideoElement>(null);
  const flujo = useRef<MediaStream | null>(null);
  const solicitud = useRef(0);
  const [camara, setCamara] = useState<"parada" | "solicitando" | "activa">(
    "parada",
  );
  const [mensaje, setMensaje] = useState("Cámara apagada.");
  const [intento, setIntento] = useState(0);
  const [salud, setSalud] = useState("Consultando la API…");

  useEffect(() => {
    return () => {
      solicitud.current += 1;
      flujo.current?.getTracks().forEach((pista) => pista.stop());
      flujo.current = null;
    };
  }, []);

  useEffect(() => {
    let vigente = true;
    const mostrar = (texto: string) => {
      if (!vigente) return;
      setSalud(texto);
      anunciar(texto);
    };

    void api
      .salud()
      .then((respuesta) => {
        if (respuesta?.estado !== "ok") throw new Error("Respuesta inesperada");
        mostrar('API disponible. GET /salud respondió {"estado":"ok"}.');
      })
      .catch(() => {
        mostrar("No se pudo comprobar la API. Espera un momento y reintenta.");
      });

    return () => {
      vigente = false;
    };
  }, [intento]);

  function mostrarCamara(texto: string) {
    setMensaje(texto);
    anunciar(texto);
  }

  function pararCamara() {
    solicitud.current += 1;
    flujo.current?.getTracks().forEach((pista) => pista.stop());
    flujo.current = null;
    if (video.current) video.current.srcObject = null;
    setCamara("parada");
    mostrarCamara("Cámara apagada.");
  }

  async function iniciarCamara() {
    if (!navigator.mediaDevices?.getUserMedia) {
      mostrarCamara("Abre esta página por HTTPS en un navegador con cámara.");
      return;
    }

    const id = ++solicitud.current;
    setCamara("solicitando");
    mostrarCamara("Esperando permiso de cámara…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      if (id !== solicitud.current || !video.current) {
        stream.getTracks().forEach((pista) => pista.stop());
        return;
      }

      flujo.current = stream;
      video.current.srcObject = stream;
      setCamara("activa");
      mostrarCamara(
        "Cámara activa. La vista previa se muestra en este dispositivo.",
      );
    } catch (error) {
      if (id !== solicitud.current) return;
      setCamara("parada");
      mostrarCamara(mensajeErrorCamara(error));
    }
  }

  return (
    <Pantalla titulo="Banco de pruebas: cámara">
      <section>
        <h2>Cámara</h2>
        <p id="estado-camara">{mensaje}</p>
        <button
          type="button"
          aria-describedby="estado-camara"
          onClick={() => {
            if (camara === "parada") void iniciarCamara();
            else pararCamara();
          }}
        >
          {camara === "parada"
            ? "Activar cámara"
            : camara === "solicitando"
              ? "Cancelar solicitud"
              : "Apagar cámara"}
        </button>
        <video
          ref={video}
          aria-label="Vista previa de la cámara"
          hidden={camara !== "activa"}
          autoPlay
          playsInline
          muted
        />
      </section>
      <section>
        <h2>Conexión con la API</h2>
        <p>{salud}</p>
        <button
          type="button"
          onClick={() => {
            setSalud("Consultando la API…");
            anunciar("Consultando la API…");
            setIntento((actual) => actual + 1);
          }}
        >
          Volver a comprobar la API
        </button>
      </section>
    </Pantalla>
  );
}
