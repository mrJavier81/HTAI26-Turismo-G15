---
id: SPEC-006
titulo: Textos de posición y avisos al huésped
estado: en curso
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

## Contrato

Implementa `Aviso` y el endpoint de avisos del [contrato, §6](CONTRATO.md#avisos--spec-006). Expone `registrar_aviso(estancia_id, tipo, texto)` para SPEC-005, SPEC-020 y SPEC-022.

## Notas

- Hace falta el artículo de cada clase (el mando, el teléfono, la botella, el vaso, el cepillo de dientes, el libro) y el de cada zona (viene en `zona.articulo`). Los obstáculos: la silla, la maleta, la mochila, el bolso.
- Las frases evitan pronombres y adjetivos que cambien con el género («llévalo», «nuevo»): por eso «Va en…» y «se ha sustituido…».
- La clase `cepillo` se dice «cepillo de dientes» y `telefono`, «teléfono».
- Las frases se oyen: una idea por frase, la información nueva al final, sin paréntesis ni símbolos en las del huésped.

## Plan y tareas

- [ ] …
