import QRCode from "qrcode";
import { useSearchParams } from "react-router";

import { semilla } from "../api/semilla";
import { Pantalla } from "../comun/Pantalla";
import "./etiquetas.css";

function CodigoQR({ url }: { url: string }) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const margen = 4;
  const lado = modules.size + margen * 2;
  const trazos: string[] = [];

  for (let fila = 0; fila < modules.size; fila += 1) {
    for (let columna = 0; columna < modules.size; columna += 1) {
      if (modules.get(fila, columna)) {
        trazos.push(`M${columna + margen} ${fila + margen}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${lado} ${lado}`}
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <rect width={lado} height={lado} fill="white" />
      <path d={trazos.join("")} fill="black" />
    </svg>
  );
}

export function Etiquetas() {
  const [parametros] = useSearchParams();
  const id = parametros.get("habitacion") ?? semilla.habitaciones[0].id;
  const habitacion = semilla.habitaciones.find((entrada) => entrada.id === id);

  // Una habitación que no está en la demo solo tiene la puerta: sirve para
  // comprobar que el lector entrega también las etiquetas ajenas.
  if (!habitacion && !/^\d+$/.test(id)) {
    return (
      <Pantalla titulo="Etiquetas para imprimir">
        <p>
          La habitación no está en la demo. Abre la hoja de la habitación 214.
        </p>
        <a href="?habitacion=214">Etiquetas de la habitación 214</a>
      </Pantalla>
    );
  }

  const nombreHabitacion = habitacion?.nombre ?? `Habitación ${id}`;
  const base = new URL(`/q/${id}/`, window.location.origin);
  const etiquetas = [
    { nombre: "Puerta", ruta: "puerta" },
    ...(habitacion?.zonas ?? []).map((zona) => ({
      nombre: zona.nombre,
      ruta: `zona/${zona.id}`,
    })),
    ...(habitacion?.pasos ?? []).map((paso) => ({
      nombre: paso.nombre,
      ruta: `paso/${paso.id}`,
    })),
  ];

  return (
    <Pantalla titulo={`Etiquetas para imprimir · ${nombreHabitacion}`}>
      <section
        className="hoja-qr"
        aria-label={`Etiquetas de ${nombreHabitacion}`}
      >
        {!habitacion && (
          <p>
            La {nombreHabitacion.toLowerCase()} no está en la demo: solo sale la
            etiqueta de la puerta, para probar etiquetas de otra habitación.
          </p>
        )}
        <p className="hoja-qr-acciones">
          <button type="button" onClick={() => window.print()}>
            Imprimir etiquetas
          </button>
        </p>
        <ul className="hoja-qr-lista">
          {etiquetas.map(({ nombre, ruta }) => {
            const url = new URL(ruta, base).href;
            return (
              <li key={ruta}>
                <strong>{nombre}</strong>
                <CodigoQR url={url} />
                <a href={url} aria-label={`Abrir etiqueta: ${nombre}`}>
                  Abrir etiqueta
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </Pantalla>
  );
}
