---
name: spec-coger
description: Reserva una spec de specs/ para quien lo pide. Comprueba que está libre, crea la rama spec/NNN-slug desde develop, la marca como en curso, la sube y prepara el PR en borrador. Úsalo cuando alguien diga que coge, empieza o se queda una spec.
argument-hint: "<número de spec> [javi|saul|fabian|jose]"
---

# Coger una spec

Argumentos: `$ARGUMENTS`. El primero es el número de la spec; el segundo, opcional, quién la coge.

Haz los pasos en orden. Si uno falla, para y explica por qué; no sigas con los siguientes.

## 1. Comprobar que se puede coger

1. Localiza `specs/NNN-*.md`. Si no existe, enseña las libres con `node scripts/tablero.mjs --libres` y para.
2. Ejecuta `node scripts/tablero.mjs` y mira la fila de esa spec:
   - **hecha** o **en curso**: di quién la tiene y para.
   - **bloqueada**: di a qué specs espera. Solo sigue si la persona confirma que quiere empezar igualmente.
   - **libre**: sigue.
3. Si `git status` enseña cambios sin guardar, para y pregunta qué hacer con ellos.

## 2. Saber quién la coge

Usa el segundo argumento. Si no hay, dedúcelo de `git config user.name`: Javier es `javi`, Saúl es `saul`, Fabián es `fabian` y José es `jose`. Si no queda claro, pregunta.

## 3. Crear la rama y marcar la spec

```bash
git fetch origin
git switch develop # si no existe localmente: git switch --track origin/develop
git pull --ff-only
git switch -c spec/NNN-slug
```

El nombre de la rama es el del archivo, sin `.md`.

En el frontmatter de la spec, cambia `estado` a `en curso` y `owner` al nombre. No toques nada más del archivo todavía.

```bash
git add specs/NNN-slug.md
git commit -m "chore(spec-NNN): la coge <nombre>"
git push -u origin spec/NNN-slug
```

## 4. Abrir el PR en borrador

El título es `SPEC-NNN · <título de la spec>`. El cuerpo sale de `.github/pull_request_template.md`, con los criterios de aceptación de la spec copiados como casillas sin marcar.

- Con `gh`: `gh pr create --base develop --draft --title "…" --body-file <archivo temporal>`.
- Sin `gh`: construye la dirección `https://github.com/<dueño>/<repo>/compare/develop...spec/NNN-slug?expand=1` a partir de `git remote get-url origin`, dásela a la persona y dile que elija «Create draft pull request». Enséñale el título y el cuerpo para que los pegue.

## 5. Preparar el trabajo

1. Lee la spec entera, `specs/FUNDAMENTOS.md` y las secciones de `specs/CONTRATO.md` que la spec enlaza.
2. Si la spec está en `borrador`, lo primero es completar su alcance y sus criterios con la persona.
3. Propón el contenido de «Plan y tareas»: una lista corta de tareas que cubra todos los criterios, en el orden en que las harías.
4. Enseña el plan y espera el visto bueno antes de escribir código.

Termina recordando que avise en el grupo de que la spec es suya.
