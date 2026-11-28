import { useParams } from "react-router";

import { PantallaPendiente } from "../comun/PantallaPendiente";

export function FichaHabitacion() {
  const { habitacion } = useParams();
  return (
    <PantallaPendiente titulo={`Habitación ${habitacion}`} spec="SPEC-009" />
  );
}
