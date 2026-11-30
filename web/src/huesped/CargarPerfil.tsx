import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { Pantalla } from "../comun/Pantalla";
import { decir } from "../voz/decir";

export function CargarPerfil({ estanciaId }: { estanciaId: string }) {
  const navegar = useNavigate();
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<{ texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (error) campo.current?.focus();
  }, [error]);

  async function cargar(evento: FormEvent) {
    evento.preventDefault();
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setError(null);
    try {
      await api.cargarPerfil(estanciaId, {
        codigo_perfil: codigo.trim().toUpperCase(),
      });
      decir("Perfil cargado.");
      navegar("/huesped/objetos", { replace: true });
    } catch (e) {
      const texto =
        e instanceof FalloApi
          ? e.detail
          : "Comprueba la conexión y vuelve a intentarlo.";
      setError({ texto });
      decir(texto, { urgente: true });
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo="¿Tienes un código de vinculación?">
      <p>
        Con el código de vinculación que guardaste al salir puedes recuperar las
        ubicaciones de tus objetos.
      </p>
      <form onSubmit={cargar}>
        <div className="campo">
          <label htmlFor="codigo-perfil">Código de vinculación</label>
          <input
            ref={campo}
            id="codigo-perfil"
            required
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            spellCheck={false}
            autoCapitalize="characters"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "error-perfil" : undefined}
          />
          {error && (
            <p id="error-perfil" className="error-campo">
              {error.texto}
            </p>
          )}
        </div>
        <div className="acciones">
          <button type="submit" aria-disabled={enviando || undefined}>
            Cargar mi perfil
          </button>
          <button
            type="button"
            className="boton-secundario"
            aria-disabled={enviando || undefined}
            onClick={() => {
              if (!ocupado.current) navegar("/huesped", { replace: true });
            }}
          >
            Continuar sin código
          </button>
        </div>
      </form>
    </Pantalla>
  );
}
