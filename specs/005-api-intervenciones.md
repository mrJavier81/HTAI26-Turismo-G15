---
id: SPEC-005
titulo: "API de intervenciones: entrada, salida y cierre"
estado: en curso
owner: javi
prioridad: P0
area: api
estimacion: 4h
depende_de: [SPEC-003, SPEC-004]
integra_con: [SPEC-006, SPEC-010, SPEC-011, SPEC-012]
casos_de_uso: [CU-35, CU-37, CU-38, CU-40, CU-42, CU-43, CU-44]
---

# SPEC-005 · API de intervenciones: entrada, salida y cierre

## Para qué

Es el bucle central visto desde el servidor. Una intervención empieza con la captura de entrada, que fija lo que dejó el huésped; sigue con la captura de salida, que se compara con esa referencia; y termina con el cierre, que solo se permite si todo coincide o está justificado.

## Alcance

**Entra**

- Los endpoints de «Intervenciones» del [contrato, §6](CONTRATO.md#intervenciones--spec-005).
- La máquina de estados: `entrada` → `salida` → `cerrada`.
- **Fijar la referencia** al terminar la entrada: lo que se ha visto pasa a ser dónde debe estar cada objeto.
- El checklist se recalcula con el motor de SPEC-004 después de cada cambio.
- Efectos del cierre sobre los objetos de la estancia y creación del aviso al huésped.

**No entra**

- La lógica de comparación (SPEC-004) y las frases (SPEC-006).
- Actualizar el perfil del huésped con lo que se ha visto, y el aviso «He anotado…» (SPEC-020).
- Reglas propias de mantenimiento (SPEC-022).

## Criterios de aceptación

1. **Abrir.** `POST /estancias/est-demo/intervenciones` con `X-Rol: limpieza` devuelve 201, fase `entrada` y todas las zonas de la habitación.
2. **Reanudar.** Si ya hay una intervención abierta en esa estancia, el mismo `POST` devuelve 200 con ella.
3. **Roles.** Con `X-Rol: huesped` o `recepcion`, 403.
4. **Entrada por zona.** `PUT …/entrada/mesilla-derecha` guarda las detecciones y añade la zona a `zonas_capturadas`. Repetirlo sustituye las anteriores. Una zona que no existe da 404.
5. **Sin imágenes.** Un cuerpo con cualquier campo que no esté en el contrato (por ejemplo `foto`) da 422.
6. **Fijar con zonas pendientes.** `POST …/entrada/fijar` con zonas sin capturar da 409 y dice cuáles faltan.
7. **Fijar.** Con todas capturadas:
   - Una detección cuya clase ya es un objeto de la estancia mueve la referencia de ese objeto a la zona y posición donde se ha visto.
   - Una detección de una clase nueva crea un objeto `personal`, con el nivel que diga el perfil para esa clase o `importante` si no dice nada.
   - Un objeto que no se ha visto en ninguna zona queda en `no_estaba`.
   - La fase pasa a `salida`, `zonas_capturadas` se vacía y la respuesta es un checklist con todos los ítems en `pendiente`.
8. **Salida por zona.** `PUT …/salida/mesilla-derecha` devuelve el checklist recalculado.
9. **Zona de paso.** `PUT …/pasos/cama-bano` con `{ "despejado": true }` deja el paso en `despejado`; con `false` y obstáculos, en `obstaculo`.
10. **Confirmar.** Una confirmación `hecho` o `justificado` se refleja en el checklist. `justificado` sin `motivo` da 422.
11. **Cierre bloqueado.** `POST …/cerrar` cuando `puede_cerrar` es falso da 409 con `bloqueos`, y no cambia nada.
12. **Cierre.** Cuando se puede cerrar:
    - La fase pasa a `cerrada`, con `cerrada_en`.
    - Los objetos en `ok` o `hecho` quedan `en_su_sitio`, con `confirmado_en` y `confirmado_por`.
    - Los justificados quedan `retirado` o `no_disponible` según el motivo, o con la referencia en `nueva_zona_id` si la hay, y con su `nota`.
    - Se crea un aviso `intervencion_cerrada` y se devuelve en la respuesta.
13. **Cerrada es cerrada.** Cualquier `PUT` o `POST` sobre una intervención cerrada da 409.
14. **De punta a punta.** Una prueba recorre el caso feliz, y otra un caso con un objeto movido que se recoloca y se vuelve a capturar.

## Contrato

Implementa el contrato §6 «Intervenciones». Usa `comparar` y `evaluar_cierre` de SPEC-004 y `aviso_cierre` de SPEC-006.

## Notas

- Si SPEC-006 no está mergeada, el aviso lleva un texto provisional («Limpieza terminada.») y quien llegue segundo conecta las dos.
- Al fijar, un objeto por clase y zona. Si hay dos de la misma clase en zonas distintas, cada detección se asigna al objeto de esa clase que ya tenía la referencia en esa zona; si no hay ninguno, al que quede libre.
- `retirado_para_lavar` y `colgado_guardado` sin zona dan `retirado`; `en_reparacion` da `no_disponible`; `apartado_del_paso` y `sustituido` dejan el objeto `en_su_sitio` en la zona que corresponda.

## Plan y tareas

- [ ] …
