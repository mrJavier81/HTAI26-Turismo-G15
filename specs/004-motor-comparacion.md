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
- Un objeto con referencia `zona_id: null` (todavía no se ha visto nunca) no genera ítem. Tampoco uno sin `posicion`.
- **Argumentos.** `salida` es `{zona_id: [Deteccion]}`, con una clave por zona capturada: una zona capturada sin nada es una lista vacía. `confirmaciones` son los `ConfirmacionHecho | ConfirmacionJustificado` del contrato; si un objeto tiene varias, manda la última. `zonas` son ids de zona. `motivos` es `{objeto_id: frase}`, como en el cuerpo de `cerrar`. `evaluar_cierre` devuelve la tupla con nombre `Cierre(puede_cerrar, bloqueos, requiere_motivo)`.
- **`requiere_motivo`** son los importantes sin resolver que no tienen motivo, o lo tienen en blanco. Los importantes no van a `bloqueos`, que solo nombra imprescindibles y zonas de paso. `puede_cerrar` es que no haya bloqueos ni motivos pendientes.
- **Referencia sin centro.** Los objetos del hotel de la semilla no traen `cx`/`cy`: sin los dos centros, el mismo sitio es solo el mismo tercio. A 0,15 justos sigue siendo el mismo sitio.
- **`visto`** se rellena siempre que el objeto se ha visto, también en `ok`, `hecho` y `justificado`.
- **Huecos de SPEC-006.** Mientras no esté mergeada, `instruccion` es `null`, `visto.texto` es `""`, `esperado.texto` es el `texto` del objeto y `bloqueos` lleva una frase provisional con la clase o el nombre del paso. Quien llegue segundo conecta `textos.instruccion`, `textos.texto_ubicacion` y `textos.bloqueo`. Para `visto.texto` hace falta el nombre de la zona, que `comparar` no recibe: o se le pasan las `Zona` de la habitación, o SPEC-005 rellena los textos después de comparar.

## Plan y tareas

- [x] `mismo_sitio` y la constante `TOLERANCIA_MISMO_SITIO` en `api/app/dominio/comparacion.py` (criterios 1 y 2).
- [x] `comparar`: filtrar lo que no se sigue (7–9), emparejar en dos pasadas, primero cada objeto en su zona y luego con las detecciones que sobran (1–6, 12, 13), y aplicar las confirmaciones encima (10, 11).
- [x] `evaluar_cierre`: bloqueos de imprescindibles y pasos, y `requiere_motivo` de importantes (14–18).
- [x] Una prueba por criterio en `api/tests/test_comparacion.py`. Pasan `pytest` y `ruff check .`.
