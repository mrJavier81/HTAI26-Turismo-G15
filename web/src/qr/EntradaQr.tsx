import { useParams } from "react-router";

import { PantallaPendiente } from "../comun/PantallaPendiente";

interface Props {
  /** Qué etiqueta se ha leído: la de la puerta, la de una zona o la de una zona de paso. */
  tipo: "puerta" | "zona" | "paso";
}

const ETIQUETA: Record<Props["tipo"], string> = {
  puerta: "Etiqueta de la puerta",
  zona: "Etiqueta de zona",
  paso: "Etiqueta de zona de paso",
};

/** Entrada desde un QR leído con la cámara del sistema. SPEC-008 la redirige según el rol. */
export function EntradaQr({ tipo }: Props) {
  const { habitacion } = useParams();
  return (
    <PantallaPendiente
      titulo={`${ETIQUETA[tipo]}, habitación ${habitacion}`}
      spec="SPEC-008"
    />
  );
}
