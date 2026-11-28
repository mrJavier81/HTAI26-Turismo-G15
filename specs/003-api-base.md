---
id: SPEC-003
titulo: "API base: habitación, estancia y estado"
estado: en curso
owner: Javier
prioridad: P0
area: api
estimacion: 3h
depende_de: [SPEC-001]
integra_con: [SPEC-006]
casos_de_uso: [CU-13, CU-19, CU-34, CU-53]
---

# SPEC-003 · API base: habitación, estancia y estado

## Para qué

Es el suelo de la API: dónde se guardan las cosas y los endpoints de lectura que usan las dos apps. El huésped vincula su móvil y consulta el estado; el personal abre la ficha de la habitación. Aquí también vive el filtro por rol, que es la mitad de la historia de privacidad que contamos al jurado.

## Alcance

**Entra**

- Decidir D1 de los [fundamentos](FUNDAMENTOS.md#decisiones-abiertas) y montar el almacén detrás de una interfaz (`api/app/almacen/`), para poder cambiarlo sin tocar las rutas.
- Carga de `datos/semilla.json` al arrancar. Los objetos del hotel pasan a ser los `ObjetoEstancia` iniciales de cada estancia, con `situacion: "sin_confirmar"`.
- Comprobación de `X-Rol` y `X-Codigo-Estancia` como dependencia de FastAPI reutilizable.
- Los endpoints de «Habitación y estancia» del [contrato, §6](CONTRATO.md#habitación-y-estancia--spec-003).
- El filtro por rol del [contrato, §7](CONTRATO.md#7-qué-ve-cada-rol) aplicado a la ficha.

**No entra**

- Intervenciones (SPEC-005) y avisos (SPEC-006).
- El campo `resumen_voz` con su frase definitiva: aquí devuelve «Habitación 214.» y SPEC-006 lo completa.
- Perfil (SPEC-019) y check-out (SPEC-023).
- Crear estancias o habitaciones (SPEC-025).

## Criterios de aceptación

1. **Habitación.** `GET /habitaciones/214` devuelve las zonas, pasos, riesgos y recorrido de la semilla. Una habitación que no existe da 404.
2. **Vincular.** `POST /estancias/vincular` con `214001` devuelve la estancia y la habitación. Un código que no existe da 404 con una frase legible. Una estancia finalizada da 410.
3. **El código no se filtra.** Ninguna respuesta incluye el campo `codigo`.
4. **Estado del huésped.** `GET /estancias/est-demo/estado` con el código correcto devuelve los objetos del hotel con su `texto` de posición. Con otro código o sin él, 403.
5. **Ficha de limpieza.** `GET /habitaciones/214/ficha` con `X-Rol: limpieza` devuelve objetos con clase, nivel, zona y posición, las zonas de paso, las insignias y `no_tocar`.
6. **Ficha de mantenimiento.** Con `X-Rol: mantenimiento`, los objetos personales llegan solo con `id`, `origen`, `zona_id` y `situacion`.
7. **Ficha sin estancia.** Una habitación sin estancia activa devuelve `estancia_id: null` y listas vacías.
8. **Roles.** Sin `X-Rol`, 401. Un huésped que pide una ficha, 403.
9. **Consentimiento.** `PUT /estancias/est-demo/consentimiento` guarda la elección con su fecha y la devuelve en la estancia.
10. **Borrar mis datos.** `DELETE /estancias/est-demo/datos` borra el perfil, los objetos personales y los avisos. Los objetos del hotel vuelven a su sitio por defecto.
11. **Reiniciar.** `POST /dev/reiniciar` deja todo como recién arrancado.
12. **Pruebas.** Cada criterio anterior tiene su prueba en `api/tests/`.

## Contrato

Implementa el contrato §6 «Habitación y estancia» y §7. Expone al resto de la API:

- El almacén (`api/app/almacen/`): leer y guardar estancias, objetos, intervenciones y avisos.
- La dependencia que valida el rol y el código de estancia.

## Notas

- Recomendación para D1: SQLite o un diccionario en memoria. La demo no necesita más y no depende de un servicio externo.
- El `texto` de cada objeto lo genera `texto_ubicacion` de SPEC-006. Si esa spec no está mergeada, deja una versión mínima en `api/app/dominio/textos.py` y quien llegue después la completa.
- Los niveles salen del perfil de la estancia; una clase que no está en el perfil es `importante`.

## Plan y tareas

**D1: memoria.** Diccionarios en memoria detrás de la interfaz `Almacen`. Se reinicia al arrancar y con `POST /dev/reiniciar`, que vuelve a leer la semilla. Sin dependencias nuevas ni servicios externos.

- [x] `api/app/almacen/`: `Almacen` (interfaz, `Protocol`) y `AlmacenMemoria`. Guarda habitaciones, estancias (con su `codigo` y su `perfil`, que nunca salen tal cual), objetos por estancia, intervenciones y avisos. Devuelve copias, para que nadie cambie el almacén sin `guardar_…`.
- [x] Al arrancar, cada estancia recibe los objetos del hotel como `ObjetoEstancia`: id `obj-<clase>` (como el mock de la web), `situacion: "sin_confirmar"`, `texto` de posición, y `nivel` y `noche` del perfil si la clase está en él; si no, `importante`.
- [x] `api/app/dominio/textos.py`, versión mínima mientras llega SPEC-006: `texto_posicion`, `texto_ubicacion` (las frases del contrato, §4) y `resumen_voz`, que devuelve «Habitación 214.».
- [x] `api/app/rutas/dependencias.py`: `AlmacenDep`, `rol_actual` (sin `X-Rol` o con un rol que no existe, 401), `solo(*roles)` (403) y `estancia_del_huesped` (rol huésped y `X-Codigo-Estancia` de esa estancia; si no, 403; si la estancia no existe, 404).
- [x] Rutas del contrato, §6: `GET /habitaciones/{id}`, `POST /estancias/vincular`, `GET /estancias/{id}/estado`, `PUT /estancias/{id}/consentimiento`, `DELETE /estancias/{id}/datos`, `GET /habitaciones/{id}/ficha` y `POST /dev/reiniciar`.
- [x] Ficha filtrada por rol (contrato, §7) en `api/app/dominio/ficha.py`, como lógica pura.
- [x] Pruebas en `api/tests/`, una por criterio.
- [x] `pytest`, `ruff check .` y `ruff format --check .`.

**Cómo se leen los huecos de la spec**

- «Cualquiera» en el contrato (`/salud`, `GET /habitaciones/{id}`, `/dev/reiniciar`) quiere decir sin `X-Rol`. El resto pide rol: sin él, 401.
- `vincular` pide `X-Rol: huesped`.
- Ficha con estancia: `pasos` son todas las zonas de paso de la habitación (como el mock). Insignias, `no_tocar` y `avisar_antes` salen del perfil; sin perfil, 0, `[]` y `false`. `intervencion_abierta` es la intervención de la estancia que no está `cerrada`.
- Ficha sin estancia activa: `estancia_id: null` y **todas** las listas vacías, también `pasos` (criterio 7). El mock de la web devuelve las zonas de paso en ese caso; no lo toco, es de otra spec.
- Mantenimiento y recepción reciben los objetos personales solo con `id`, `origen`, `zona_id` y `situacion`. Recepción no sale en los criterios, pero el contrato, §7, solo le deja ver cuántos objetos hay.
- **Hueco del contrato, pendiente de un PR aparte.** Esos objetos reducidos no encajan en `Ficha.objetos: ObjetoEstancia[]`, que pide `clase`, `nivel`, `noche`… La API sigue el texto del §7 y omite los campos, sin tocar `contrato.py` ni `tipos.ts`. Falta un PR de contrato que les dé tipo propio (por ejemplo, `ObjetoReservado`). Hasta entonces, SPEC-009 no puede fiarse de `clase` cuando `origen` es `personal` y el rol no es limpieza.
- `ultima_intervencion` en el estado es `null`. La rellenan SPEC-005 y SPEC-006.
- Borrar mis datos no toca el consentimiento ni las intervenciones.
