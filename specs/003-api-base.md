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

- [ ] …
