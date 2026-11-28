import { Outlet } from "react-router";

interface Props {
  /** huesped: botones de 44 px o más. personal: de 56 px o más. */
  para: "huesped" | "personal";
}

/** Envuelve un grupo de rutas y fija el tamaño mínimo de sus botones (tokens.css). */
export function Toque({ para }: Props) {
  return (
    <div className={`toque-${para}`}>
      <Outlet />
    </div>
  );
}
