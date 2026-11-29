---
id: SPEC-006
titulo: Textos de posición y avisos al huésped
estado: hecha
owner: saul
prioridad: P0
area: api
estimacion: 2.5h
depende_de: [SPEC-001]
integra_con: [SPEC-003, SPEC-004, SPEC-005, SPEC-014]
casos_de_uso: [CU-31]
---

# SPEC-006 · Textos de posición y avisos al huésped

## Para qué

Todo lo que oye el huésped y lee el personal sale de aquí. Una persona ciega va a escuchar estas frases con un lector de pantalla, así que tienen que ser naturales, cortas y sin errores de concordancia. Se generan en un solo sitio, en el servidor, para que la web no componga frases.

## Alcance

**Entra**

En `api/app/dominio/textos.py`, funciones puras:

- `texto_posicion(posicion)` y `texto_ubicacion(zona, posicion)`.
- `lista_natural(["mando", "teléfono", "botella"])`: «mando, teléfono y botella».
- `instruccion(item)`: la frase que guía al personal para recolocar.
- `bloqueo(...)`: las frases de por qué no se puede cerrar.
- `aviso_cierre(intervencion, items)`: el aviso al huésped al cerrar.
- `resumen_voz(habitacion, ultima_intervencion)`: lo que se oye al escanear la puerta.

Y además:

- Guardar los avisos y servir `GET /estancias/{id}/avisos`.
- Rellenar `resumen_voz` en `GET /estancias/{id}/estado`.

**No entra**

- El alias privado que el huésped da a sus objetos: las frases usan el nombre genérico de la clase.
- Avisos de «Voy», de perfil actualizado (SPEC-020) y de mantenimiento (SPEC-022).
- Otros idiomas.

## Criterios de aceptación

Las frases son literales: las pruebas las comparan tal cual.

1. **Las nueve posiciones.** `texto_posicion` devuelve las nueve frases de la tabla del [contrato, §4](CONTRATO.md#4-posición-por-tercios).
2. **Ubicación.** «mesilla derecha, delante a la izquierda».
3. **Instrucción, otra zona.** «Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.»
4. **Instrucción, misma zona.** «Mando: está delante a la derecha. Va delante a la izquierda.»
5. **Instrucción, falta.** «Mando: no lo veo. Va en la mesilla derecha, delante a la izquierda.»
6. **Bloqueos.** «Falta confirmar la botella (imprescindible).» y «Falta confirmar la zona de paso de la cama al baño.»
7. **Aviso, todo bien.** «Limpieza terminada a las 11:42. Todo en su sitio.»
8. **Aviso con un cambio justificado.** «Limpieza terminada a las 11:42. Todo en su sitio salvo: el vaso se ha retirado para lavar.»
9. **Aviso con varios.** Los cambios van separados por punto y coma, y cada uno dice la zona nueva si la hay: «…salvo: el vaso se ha retirado para lavar; el libro se ha apartado del paso y está en el escritorio.»
10. **Aviso de mantenimiento.** Empieza por «Mantenimiento ha terminado a las 16:05.»
11. **Concordancia.** Una prueba genera el aviso de cada clase con cada motivo; ninguna frase contiene «el botella», «la mando», «en la escritorio» ni «en el mesilla».
12. **Resumen sin intervenciones.** «Habitación 214. Preparada.»
13. **Resumen tras un cierre.** «Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.» Si hubo cambios justificados, los añade igual que el aviso.
14. **Hora.** Las horas van en formato de 24 horas y en la hora de Madrid.
15. **Avisos.** `GET /estancias/est-demo/avisos` los devuelve del más antiguo al más reciente; con `desde`, solo los posteriores. Sin el código de la estancia, 403.
16. **Aviso con objetos sin confirmar.** Si un importante se cierra sin resolver (con un motivo del personal), el aviso no dice «Todo en su sitio» ni el motivo: «Limpieza terminada a las 11:42. No se ha podido confirmar el cepillo de dientes.» Con varios, en plural: «No se han podido confirmar el cepillo de dientes y el libro.» Si además hay cambios justificados, van antes: «…11:42. El vaso se ha retirado para lavar. No se ha podido confirmar el cepillo de dientes.»
17. **Resumen sin confirmar.** El resumen cuenta lo mismo que el aviso de la última intervención: «Habitación 214. Revisada hoy a las 11:42. No se ha podido confirmar el cepillo de dientes.» Si no tiene el checklist y `todo_en_su_sitio` es falso, no dice «Todo en su sitio».

## Contrato

Implementa `Aviso` y el endpoint de avisos del [contrato, §6](CONTRATO.md#avisos--spec-006). Expone `registrar_aviso(estancia_id, tipo, texto)` para SPEC-005, SPEC-020 y SPEC-022.

## Notas

- Hace falta el artículo de cada clase (el mando, el teléfono, la botella, el vaso, el cepillo de dientes, el libro) y el de cada zona (viene en `zona.articulo`). Los obstáculos: la silla, la maleta, la mochila, el bolso.
- Las frases evitan pronombres y adjetivos que cambien con el género («llévalo», «nuevo»): por eso «Va en…» y «se ha sustituido…».
- La clase `cepillo` se dice «cepillo de dientes» y `telefono`, «teléfono».
- Las frases se oyen: una idea por frase, la información nueva al final, sin paréntesis ni símbolos en las del huésped.

### Decisiones al implementar

Huecos de la spec, acordados con la persona antes de empezar:

- **Frases de los motivos.** `retirado_para_lavar`: «se ha retirado para lavar». `colgado_guardado`: «se ha guardado». `apartado_del_paso`: «se ha apartado del paso». `en_reparacion`: «está en reparación». `sustituido`: «se ha sustituido». Con `nueva_zona_id`, se añade «y está en el escritorio».
- **«No lo veo».** El criterio 5 usa un pronombre que cambia con el género. Concuerda con la clase: «Mando: no lo veo», «Botella: no la veo».
- **Bloqueos.** Son dos funciones: `bloqueo_objeto(clase, nivel)` y `bloqueo_paso(nombre)`. El motor de SPEC-004 ya las usa en lugar de sus frases provisionales.
- **Instrucción.** Necesita los nombres de las zonas, así que la firma es `instruccion(item, zonas)`. Si el ítem no está `movido` ni `falta`, devuelve `None`.
- **Hora.** Formato de 24 horas, sin cero delante y en la hora de Madrid: «a las 9:05», «a las 16:05». A la una se dice «a la 1:05». Hace falta el paquete `tzdata`: en Windows, Python no trae los husos horarios.
- **Revisión que no es de hoy.** El resumen dice «Revisada ayer a las…» y, si es más antigua, «Revisada el 3 de diciembre a las…».
- **Cambios en el resumen.** `UltimaIntervencion` no trae los ítems, así que `resumen_voz(habitacion, ultima, items)` recibe aparte el checklist con el que se cerró la última intervención. Así cuenta lo mismo que el aviso.
- **Aviso y zonas.** `aviso_cierre(intervencion, items, zonas)` necesita las zonas para decir la zona nueva de un cambio («y está en el escritorio»).
- **Los motivos que escribe el personal** al cerrar, para los importantes sin resolver, no llegan al huésped por ningún sitio: ni en el aviso, ni en el resumen, ni en la `nota` del objeto que devuelve `/estado`. Acordado con SPEC-005 (criterios 16 y 17). La `nota` de esos objetos es `NOTA_SIN_CONFIRMAR`: «no se ha podido confirmar».
  - **Cambia con la [SPEC-028](028-motivos-al-huesped.md).** El texto sigue sin reenviarse ni guardarse. Pero si el motivo es «No lo encuentro» o «El huésped se lo ha llevado» y el detector tampoco ha visto el objeto, el aviso y el resumen dicen «No se ha encontrado el teléfono.» y la `nota` es `NOTA_NO_ENCONTRADO`: «no se ha encontrado». Para eso, `aviso_cierre` y `resumen_voz` reciben `no_encontrados`, los `objeto_id` que decide el cierre.
- **Nota de un justificado.** `nota_motivo(motivo)` devuelve la misma frase que el aviso, «se ha retirado para lavar». No lleva participios («retirado», «retirada»), así que vale para cualquier clase, y encaja con SPEC-017 («El vaso se ha retirado para lavar»).
- **Mantenimiento.** El criterio 10 es el aviso de cierre de una intervención de mantenimiento. El aviso de sustituir un objeto es de SPEC-022.
- **`registrar_aviso`.** Recibe también el almacén: `registrar_aviso(almacen, estancia_id, tipo, texto)`. La fecha lleva microsegundos, para que dos avisos del mismo segundo no se pierdan con `desde`.
- **`desde`.** Devuelve los avisos estrictamente posteriores. Una fecha mal escrita da 422 con una frase legible.

### Lo que queda para SPEC-005

- Rellenar `ultima_intervencion` en el estado y pasar a `resumen_voz` los ítems del checklist con el que se cerró.
- Llamar a `aviso_cierre(intervencion, items, habitacion.zonas)`, con las zonas, y guardar el aviso con `registrar_aviso`.
- La `nota` de un importante que se cierra sin resolver es `NOTA_SIN_CONFIRMAR`, no el motivo escrito. La de un justificado sale de `nota_motivo(motivo)`.
- Rellenar `instruccion` y `visto.texto` en el checklist. `comparar` solo recibe los ids de las zonas, no sus nombres.

## Plan y tareas

- [x] Posiciones, ubicación, lista natural, nombres y artículos de clases y obstáculos, y hora de Madrid (criterios 1, 2 y 14).
- [x] `instruccion`, `bloqueo_objeto` y `bloqueo_paso`; el motor de SPEC-004 usa los bloqueos (criterios 3 a 6).
- [x] `aviso_cierre` y `cambios_justificados`, con la prueba de concordancia (criterios 7 a 11).
- [x] `resumen_voz` definitivo (criterios 12 y 13).
- [x] `registrar_aviso` y `GET /estancias/{id}/avisos` con `desde` (criterio 15).
- [x] El estado usa el `resumen_voz` definitivo.
- [x] Objetos que se cierran sin confirmar: frase neutra en el aviso y en el resumen, `nota_motivo` y `NOTA_SIN_CONFIRMAR` (criterios 16 y 17).
- [x] `tzdata` en `requirements.txt`; `pytest` y `ruff check .` pasan.
