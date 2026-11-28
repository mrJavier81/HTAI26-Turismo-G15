import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router";

interface Props {
  /** El <h1> de la pantalla. También da el título del documento. */
  titulo: string;
  children?: ReactNode;
}

/**
 * Toda pantalla empieza por aquí. Pone el título del documento y el <h1>, y al
 * cambiar de ruta lleva el foco al <h1> (WCAG 2.4.2 y 2.4.3): así el lector de
 * pantalla anuncia dónde se ha llegado y el teclado sigue desde ahí.
 */
export function Pantalla({ titulo, children }: Props) {
  const encabezado = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = `${titulo} · Mi Sitio`;
  }, [titulo]);

  useEffect(() => {
    encabezado.current?.focus();
  }, [pathname]);

  return (
    <>
      <h1 ref={encabezado} tabIndex={-1}>
        {titulo}
      </h1>
      {children}
    </>
  );
}
