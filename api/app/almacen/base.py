"""La interfaz del almacén. Las rutas solo hablan con esto.

D1 (specs/FUNDAMENTOS.md): para la demo, en memoria. Cambiar a SQLite o a
Supabase es escribir otra clase que cumpla `Almacen`, sin tocar las rutas.
"""

from typing import Protocol

from app.contrato import Aviso, Intervencion, ObjetoEstancia, ObjetoPerfil
from app.dominio.intervencion import TrabajoIntervencion
from app.dominio.perfil import CambioPerfil
from app.semilla import EstanciaSemilla, HabitacionSemilla

EstanciaGuardada = EstanciaSemilla
"""La estancia tal como se guarda: con su `codigo` y su `perfil`.

No se devuelve nunca tal cual: `dominio.estancia.como_estancia` los quita.
"""


class Almacen(Protocol):
    """Leer y guardar. Lo que devuelve son copias: cambiarlas no cambia el almacén."""

    def reiniciar(self) -> None:
        """Lo deja todo como recién arrancado, con la semilla."""

    # --- Habitaciones: fijas, vienen de la semilla ---

    def habitacion(self, habitacion_id: str) -> HabitacionSemilla | None: ...

    # --- Estancias ---

    def estancia(self, estancia_id: str) -> EstanciaGuardada | None: ...

    def estancias(self) -> list[EstanciaGuardada]:
        """Todas, para el panel de recepción (SPEC-025)."""

    def estancia_por_codigo(self, codigo: str) -> EstanciaGuardada | None: ...

    def estancia_activa(self, habitacion_id: str) -> EstanciaGuardada | None:
        """La estancia con `estado: "activa"` en esa habitación, si la hay."""

    def guardar_estancia(self, estancia: EstanciaGuardada) -> None: ...

    def guardar_para_volver(self, objetos: list[ObjetoPerfil]) -> str: ...

    def recuperar_para_volver(self, codigo: str) -> list[ObjetoPerfil] | None: ...

    def borrar_intervenciones(self, estancia_id: str) -> None: ...

    # --- Objetos de una estancia ---

    def objetos(self, estancia_id: str) -> list[ObjetoEstancia]: ...

    def guardar_objetos(self, estancia_id: str, objetos: list[ObjetoEstancia]) -> None:
        """Sustituye todos los objetos de la estancia."""

    # --- Intervenciones ---

    def intervencion(self, intervencion_id: str) -> Intervencion | None: ...

    def intervenciones(self, estancia_id: str) -> list[Intervencion]:
        """Las de la estancia, en el orden en que se guardaron por primera vez."""

    def guardar_intervencion(self, intervencion: Intervencion) -> None: ...

    def trabajo(self, intervencion_id: str) -> TrabajoIntervencion:
        """Lo capturado en esa intervención. Vacío si aún no hay nada."""

    def guardar_trabajo(
        self, intervencion_id: str, trabajo: TrabajoIntervencion
    ) -> None: ...

    # --- Avisos ---

    def avisos(self, estancia_id: str) -> list[Aviso]:
        """Los de la estancia, en el orden en que se guardaron."""

    def aviso(self, aviso_id: str) -> Aviso | None: ...

    def guardar_aviso(self, aviso: Aviso) -> None: ...

    def borrar_avisos(self, estancia_id: str) -> None:
        """Borra los avisos de la estancia y lo guardado para deshacerlos."""

    # --- Lo que deshace un aviso `perfil_actualizado` (SPEC-020) ---

    def cambio_de_aviso(self, aviso_id: str) -> CambioPerfil | None: ...

    def guardar_cambio_de_aviso(self, aviso_id: str, cambio: CambioPerfil) -> None: ...
