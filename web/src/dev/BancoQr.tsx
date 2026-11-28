import { useRef, useState } from "react";

import { semilla } from "../api/semilla";
import { Pantalla } from "../comun/Pantalla";
import { EntradaManual } from "../qr/EntradaManual";
import { LectorQR } from "../qr/LectorQR";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anunciar } from "../voz/anunciar";
import { describirEtiqueta } from "./describirEtiqueta";

export function BancoQr() {
  const alternativa = useRef<HTMLHeadingElement>(null);
  const [etiqueta, setEtiqueta] = useState<EtiquetaQR | null>(null);
  const habitacion = semilla.habitaciones[0];

  return (
    <Pantalla titulo="Banco de pruebas: lector de QR">
      <LectorQR
        onLeida={setEtiqueta}
        describir={describirEtiqueta}
        onFallo={() => alternativa.current?.focus()}
      />
      {etiqueta && <p>Última etiqueta: {describirEtiqueta(etiqueta)}.</p>}
      <EntradaManual
        habitacion={habitacion}
        tituloRef={alternativa}
        onLeida={(e) => {
          setEtiqueta(e);
          anunciar(`Selección manual. ${describirEtiqueta(e)}.`);
        }}
      />
    </Pantalla>
  );
}
