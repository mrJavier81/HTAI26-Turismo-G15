---
id: SPEC-004
titulo: Motor de comparación
estado: en curso
owner: fabian
prioridad: P0
area: api
estimacion: 3h
depende_de: [SPEC-001]
integra_con: [SPEC-005, SPEC-006]
casos_de_uso: [CU-39, CU-44]
---

# SPEC-004 · Motor de comparación

## Para qué

Es el corazón de la propuesta: decidir si cada objeto ha vuelto a su sitio y si la habitación se puede cerrar. Son funciones puras, sin base de datos ni HTTP, para poder probarlas caso por caso y fiarnos de ellas en la demo.

## Alcance

**Entra**

En `api/app/dominio/comparacion.py`:

- `mismo_sitio(a, b)`: la regla del [contrato, §4](CONTRATO.md#4-posición-por-tercios).
- `comparar(objetos, salida, confirmaciones, zonas)`: devuelve los `ItemChecklist`.
  - `objetos`: los `ObjetoEstancia` con su referencia.
  - `salida`: las detecciones por zona, solo de las zonas ya capturadas.
  - `confirmaciones`: los «Hecho» y los cambios justificados.
  - `zonas`: las zonas que cubre la intervención.
- `evaluar_cierre(items, pasos, motivos)`: devuelve `puede_cerrar`, `bloqueos` y `requiere_motivo`.

**No entra**

- Endpoints y guardado (SPEC-005).
- Las frases de `instruccion` y de `bloqueos` (SPEC-006): aquí se llama a esas funciones o se deja el hueco.
- Detección de obstáculos (SPEC-021): `evaluar_cierre` solo mira el estado de cada paso.

## Criterios de aceptación

Cada uno es una prueba en `api/tests/test_comparacion.py`.

**Comparar**

1. **En su sitio.** El mando tiene la referencia en la mesilla derecha, delante a la izquierda, y la salida lo ve ahí: `ok`.
2. **Frontera entre tercios.** Referencia con `cx = 0,32` y salida con `cx = 0,35`, mismo `cy`: `ok`, aunque el tercio cambie.
3. **Movido dentro de la zona.** Misma zona, otro tercio y centros a más de 0,15: `movido`, con `visto` en la posición nueva.
4. **Movido a otra zona.** El mando se ve en el escritorio: `movido`, con `visto.zona_id = "escritorio"`, aunque la mesilla aún no se haya capturado.
5. **Falta.** La zona del objeto ya se ha capturado y su clase no se ve en ninguna zona: `falta`.
6. **Pendiente.** La zona del objeto no se ha capturado y su clase no se ve en ninguna otra: `pendiente`.
7. **Secundarios.** Un objeto de nivel secundario no genera ítem.
8. **No estaba.** Un objeto con `situacion: "no_estaba"` no genera ítem.
9. **Fuera de la intervención.** Un objeto cuya zona no está en `zonas` no genera ítem.
10. **Hecho.** Con una confirmación `hecho`, el ítem es `hecho` vea lo que vea el detector.
11. **Justificado.** Con una confirmación `justificado`, el ítem es `justificado` y conserva `motivo` y `nueva_zona_id`.
12. **Dos objetos de la misma clase.** Hay un vaso en el lavabo y otro en la mesilla. La salida ve un vaso en el lavabo y ninguno en la mesilla: el del lavabo es `ok` y el de la mesilla es `falta`. Primero se emparejan los que están en su zona; solo las detecciones que sobran explican un `movido`.
13. **Lo que sobra.** Una detección de una clase que no está en la referencia no genera ítem ni error.

**Cerrar**

14. **Imprescindible sin resolver.** Con un imprescindible en `pendiente`, `movido` o `falta`, `puede_cerrar` es falso y `bloqueos` lo nombra.
15. **Zona de paso.** Con un paso en `pendiente` u `obstaculo`, `puede_cerrar` es falso y `bloqueos` lo nombra.
16. **Importante sin motivo.** Con un importante sin resolver y sin motivo, `puede_cerrar` es falso y su `objeto_id` está en `requiere_motivo`.
17. **Importante con motivo.** Si ese objeto tiene motivo, `puede_cerrar` es verdadero.
18. **Todo bien.** Con todos los ítems en `ok`, `hecho` o `justificado` y todos los pasos despejados, `puede_cerrar` es verdadero y `bloqueos` está vacío.

## Contrato

Devuelve `ItemChecklist` y los tres campos de cierre de `Checklist` ([contrato, §2](CONTRATO.md#2-tipos)). La usa SPEC-005.

## Notas

- La tolerancia de 0,15 es una constante con nombre. Si en los ensayos da falsos «movido» o deja pasar cambios reales, se ajusta aquí y en el contrato.
- Un objeto con referencia `zona_id: null` (todavía no se ha visto nunca) no genera ítem.

## Plan y tareas

- [ ] …
