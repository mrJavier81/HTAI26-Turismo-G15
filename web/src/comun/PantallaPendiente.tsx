import { Pantalla } from "./Pantalla";

interface Props {
  titulo: string;
  /** La spec que construye esta pantalla, por ejemplo "SPEC-010". */
  spec: string;
}

/** Hueco de una pantalla que todavía no está hecha. Cada spec la sustituye por la suya. */
export function PantallaPendiente({ titulo, spec }: Props) {
  return (
    <Pantalla titulo={titulo}>
      <p>Esta pantalla está por hacer ({spec}).</p>
    </Pantalla>
  );
}
