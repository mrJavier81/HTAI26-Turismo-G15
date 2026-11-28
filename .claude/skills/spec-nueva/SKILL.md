---
name: spec-nueva
description: Crea una spec nueva en specs/ a partir de la plantilla, con el siguiente número libre, y la añade a la lista. Úsalo cuando haga falta trabajo que no está en ninguna spec, o cuando una spec se alargue y haya que partirla.
argument-hint: "<título de la spec>"
---

# Crear una spec nueva

Título propuesto: `$ARGUMENTS`.

## 1. Comprobar que hace falta

Busca en `specs/` si ya hay una spec que cubra esto, entera o en su apartado «No entra». Si la hay, dilo: puede que baste con ampliarla o que ya esté descartado a propósito.

## 2. Elegir el número

El siguiente al más alto que exista, mirando tres sitios para no chocar con alguien que esté creando otra a la vez:

```bash
git fetch origin
ls specs/
git branch -r --list "origin/spec/*"
```

## 3. Escribirla

Copia `specs/_plantilla.md` a `specs/NNN-slug.md`, borra el comentario de ayuda y rellena, preguntando a la persona lo que no sepas:

- **Para qué:** quién lo usa, qué problema le resuelve y en qué momento de la demo se ve.
- **Alcance:** qué entra y qué no. Lo que no entra, con la spec que lo cubre si la hay.
- **Criterios de aceptación:** cada uno comprobable con una prueba o a mano. Si no se puede comprobar, no es un criterio.
- **Contrato:** qué consume y qué expone. Si necesita cambiar `specs/CONTRATO.md`, dilo en este apartado; el cambio va en un PR aparte.
- **Frontmatter:** prioridad (P0, P1 o P2), área, estimación en horas, `depende_de` (specs que tienen que estar hechas en `develop` antes) e `integra_con` (specs con las que conecta después).

Una spec es un trozo que una persona termina en dos a cinco horas. Si sale más grande, pártela en dos.

Si faltan decisiones para cerrarla, déjala con `estado: borrador` y los criterios mínimos; si está completa, `estado: libre`.

## 4. Añadirla a la lista

Añade su fila en la tabla de su prioridad en `specs/README.md`.

## 5. Subirla

Comprueba que el tablero la lee bien: `node scripts/tablero.mjs --sin-red`.

Si la persona la va a coger ahora mismo, sigue con `/spec-coger NNN` y la spec viaja en esa rama. Si no, va en un PR pequeño aparte, desde una rama `docs/spec-NNN-slug`, para que el resto la vea pronto.
