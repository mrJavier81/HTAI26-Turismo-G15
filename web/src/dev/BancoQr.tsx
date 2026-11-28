import { useRef, useState } from "react";

import { semilla } from "../api/semilla";
import { Pantalla } from "../comun/Pantalla";
import { EntradaManual } from "../qr/EntradaManual";
import { LectorQR } from "../qr/LectorQR";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anunciar } from "../voz/anunciar";

export function BancoQr() {
  const alternativa = useRef<HTMLHeadingElement>(null);
  const [etiqueta, setEtiqueta] = useState<EtiquetaQR | null>(null);
  const habitacion = semilla.habitaciones[0];

  return (
    <Pantalla titulo="Banco de pruebas: lector de QR">
      <LectorQR
        onLeida={setEtiqueta}
        onFallo={() => alternativa.current?.focus()}
      />
      {etiqueta && (
        <p>
          Habitación {etiqueta.habitacion}, {etiqueta.tipo}
          {etiqueta.id ? `: ${etiqueta.id}` : ""}.
        </p>
      )}
      <EntradaManual
        habitacion={habitacion}
        tituloRef={alternativa}
        onLeida={(e) => {
          setEtiqueta(e);
          anunciar(
            `Selección manual. Habitación ${e.habitacion}, ${e.tipo} ${e.id ?? ""}.`,
          );
        }}
      />
    </Pantalla>
  );
}
