"""El almacén en memoria: diccionarios que se rellenan con la semilla al arrancar."""

import secrets
from collections.abc import Callable

from app.almacen.base import EstanciaGuardada
from app.contrato import Aviso, Intervencion, ObjetoEstancia, ObjetoPerfil
from app.dominio.estancia import objetos_iniciales
from app.dominio.intervencion import TrabajoIntervencion
from app.dominio.perfil import CambioPerfil
from app.semilla import HabitacionSemilla, Semilla, cargar_semilla


class AlmacenMemoria:
    """Cumple `Almacen`. Guarda y devuelve copias, para no compartir objetos."""

    def __init__(self, cargar: Callable[[], Semilla] = cargar_semilla) -> None:
        self._cargar = cargar
        self.reiniciar()

    def reiniciar(self) -> None:
        semilla = self._cargar()
        self._habitaciones = {h.id: h for h in semilla.habitaciones}
        self._perfiles_para_volver: dict[str, list[ObjetoPerfil]] = {}
        self._estancias = {e.id: e for e in semilla.estancias}
        # Antes de la primera intervención: los objetos del hotel en su sitio.
        self._objetos = {
            e.id: objetos_iniciales(self._habitaciones[e.habitacion_id], e.perfil)
            for e in semilla.estancias
        }
        self._intervenciones: dict[str, Intervencion] = {}
        self._trabajos: dict[str, TrabajoIntervencion] = {}
        self._avisos: dict[str, list[Aviso]] = {}
        self._cambios: dict[str, CambioPerfil] = {}

    # --- Habitaciones ---

    def habitacion(self, habitacion_id: str) -> HabitacionSemilla | None:
        habitacion = self._habitaciones.get(habitacion_id)
        return habitacion.model_copy(deep=True) if habitacion else None

    # --- Estancias ---

    def estancia(self, estancia_id: str) -> EstanciaGuardada | None:
        estancia = self._estancias.get(estancia_id)
        return estancia.model_copy(deep=True) if estancia else None

    def estancias(self) -> list[EstanciaGuardada]:
        return [e.model_copy(deep=True) for e in self._estancias.values()]

    def estancia_por_codigo(self, codigo: str) -> EstanciaGuardada | None:
        for estancia in self._estancias.values():
            if estancia.codigo == codigo:
                return estancia.model_copy(deep=True)
        return None

    def estancia_activa(self, habitacion_id: str) -> EstanciaGuardada | None:
        for estancia in self._estancias.values():
            if estancia.habitacion_id == habitacion_id and estancia.estado == "activa":
                return estancia.model_copy(deep=True)
        return None

    def guardar_estancia(self, estancia: EstanciaGuardada) -> None:
        self._estancias[estancia.id] = estancia.model_copy(deep=True)

    # --- Objetos ---

    def guardar_para_volver(self, objetos: list[ObjetoPerfil]) -> str:
        while True:
            codigo = "MS-" + "".join(
                secrets.choice("23456789ABCDEFGHJKLMNPQRSTUVWXYZ") for _ in range(6)
            )
            if codigo not in self._perfiles_para_volver:
                self._perfiles_para_volver[codigo] = [
                    o.model_copy(deep=True) for o in objetos
                ]
                return codigo

    def recuperar_para_volver(self, codigo: str) -> list[ObjetoPerfil] | None:
        objetos = self._perfiles_para_volver.get(codigo)
        return None if objetos is None else [o.model_copy(deep=True) for o in objetos]

    def borrar_intervenciones(self, estancia_id: str) -> None:
        for intervencion in self.intervenciones(estancia_id):
            self._trabajos.pop(intervencion.id, None)
            del self._intervenciones[intervencion.id]

    def objetos(self, estancia_id: str) -> list[ObjetoEstancia]:
        return [o.model_copy(deep=True) for o in self._objetos.get(estancia_id, [])]

    def guardar_objetos(self, estancia_id: str, objetos: list[ObjetoEstancia]) -> None:
        self._objetos[estancia_id] = [o.model_copy(deep=True) for o in objetos]

    # --- Intervenciones ---

    def intervencion(self, intervencion_id: str) -> Intervencion | None:
        intervencion = self._intervenciones.get(intervencion_id)
        return intervencion.model_copy(deep=True) if intervencion else None

    def intervenciones(self, estancia_id: str) -> list[Intervencion]:
        return [
            i.model_copy(deep=True)
            for i in self._intervenciones.values()
            if i.estancia_id == estancia_id
        ]

    def guardar_intervencion(self, intervencion: Intervencion) -> None:
        self._intervenciones[intervencion.id] = intervencion.model_copy(deep=True)

    def trabajo(self, intervencion_id: str) -> TrabajoIntervencion:
        trabajo = self._trabajos.get(intervencion_id)
        return trabajo.model_copy(deep=True) if trabajo else TrabajoIntervencion()

    def guardar_trabajo(
        self, intervencion_id: str, trabajo: TrabajoIntervencion
    ) -> None:
        self._trabajos[intervencion_id] = trabajo.model_copy(deep=True)

    # --- Avisos ---

    def avisos(self, estancia_id: str) -> list[Aviso]:
        return [a.model_copy(deep=True) for a in self._avisos.get(estancia_id, [])]

    def aviso(self, aviso_id: str) -> Aviso | None:
        for avisos in self._avisos.values():
            for aviso in avisos:
                if aviso.id == aviso_id:
                    return aviso.model_copy(deep=True)
        return None

    def guardar_aviso(self, aviso: Aviso) -> None:
        avisos = self._avisos.setdefault(aviso.estancia_id, [])
        copia = aviso.model_copy(deep=True)
        for i, guardado in enumerate(avisos):
            if guardado.id == aviso.id:
                avisos[i] = copia  # actualizar no cambia el orden
                return
        avisos.append(copia)

    def borrar_avisos(self, estancia_id: str) -> None:
        for aviso in self._avisos.pop(estancia_id, []):
            self._cambios.pop(aviso.id, None)

    # --- Lo que deshace un aviso ---

    def cambio_de_aviso(self, aviso_id: str) -> CambioPerfil | None:
        cambio = self._cambios.get(aviso_id)
        return cambio.model_copy(deep=True) if cambio else None

    def guardar_cambio_de_aviso(self, aviso_id: str, cambio: CambioPerfil) -> None:
        self._cambios[aviso_id] = cambio.model_copy(deep=True)
