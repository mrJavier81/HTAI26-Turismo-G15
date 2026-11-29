---
name: spec-cerrar
description: Cierra la spec de la rama actual. Repasa sus criterios de aceptación uno a uno, pasa las comprobaciones, actualiza la spec y deja el PR listo para revisar. Úsalo cuando alguien diga que ha terminado una spec o que quiere pasar el PR a revisión.
---

# Cerrar una spec

Trabaja sobre la spec de la rama actual: la rama `spec/NNN-slug` corresponde a `specs/NNN-slug.md`. Si la rama no es de una spec, dilo y para.

## 1. Repasar los criterios

Lee la sección «Criterios de aceptación» y recorre cada criterio. Para cada uno, una de tres:

- **Comprobado con una prueba:** di cuál y ejecútala.
- **Comprobado a mano:** di qué has hecho y qué has visto.
- **Sin comprobar:** di por qué. Lo habitual es que haga falta un móvil, una cámara o un lector de pantalla. Deja escrito el paso a paso para que lo haga la persona.

No marques como comprobado nada que no hayas visto funcionar. Un criterio que falla no se cierra: arréglalo, o dile a la persona que falla y qué opciones hay.

## 2. Pasar las comprobaciones

Ejecuta las pruebas, el lint y la build con los comandos de `AGENTS.md`. Si algo falla, enseña la salida y arréglalo antes de seguir.

## 3. Comprobar los límites

- `git diff origin/develop...HEAD --stat`: ¿hay cambios fuera de lo que pide la spec? Si los hay, justifícalos o quítalos.
- ¿Se ha tocado `specs/CONTRATO.md`, `web/src/contrato/` o `api/app/contrato.py`? Eso va en un PR aparte: avisa.
- Repasa «Lo que no se negocia» de `AGENTS.md` contra el diff: accesibilidad, fotos que no salen del móvil, datos ficticios.

## 4. Poner la spec al día

- Si lo construido se desvía de la spec, corrige la spec para que cuente lo que hay y apunta el desvío para el PR.
- Marca las tareas hechas en «Plan y tareas».
- Cambia `estado` a `hecha` en el frontmatter cuando todos los criterios estén comprobados. Si queda una prueba que requiere desplegar en Render desde `develop`, deja `estado: en curso` y documenta la prueba pendiente.
- **Para el pitch.** Si la spec aporta algo que ayude a vender Mi Sitio, añade una fila en «Por spec» de `docs/argumentos-pitch.md`: el argumento en una frase, lo que lo respalda (la prueba o la comprobación a mano) y el momento del vídeo en que se ve. Solo lo comprobado. Si la spec tiene una sección «Para el pitch», parte de ella. Si no aporta nada que contar, no añadas nada.

## 5. Dejar el PR listo

```bash
git fetch origin
git merge origin/develop
```

Resuelve los conflictos si los hay y vuelve a pasar las comprobaciones. Después, haz commit y sube la rama.

Rellena la descripción del PR con `.github/pull_request_template.md`: cada criterio con su casilla, marcada solo si está comprobado, y cómo se ha comprobado. Los que quedan sin comprobar, con su paso a paso.

- Con `gh`: `gh pr edit --body-file <archivo temporal>` y marca el PR de base `develop` como listo con `gh pr ready`.
- Sin `gh`: enseña el texto para que la persona lo pegue y pulse «Ready for review».

No hagas el merge. Termina diciendo qué queda por comprobar a mano y recordando que pida la revisión en el grupo.
