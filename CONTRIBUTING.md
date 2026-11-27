# Cómo trabajamos

Desarrollo guiado por specs: **primero se escribe qué hay que construir y cómo se comprueba; después se construye**. Cada spec es un trozo del MVP que una persona termina en unas horas. Se coge, se hace en su rama y entra a `main` por PR.

Las specs están en [`specs/`](specs/README.md).

## El ciclo de una spec

### 1. Elegir

```bash
node scripts/tablero.mjs --libres
```

Enseña las que se pueden coger ahora. Las P0 van antes que las P1, y las P1 antes que las P2.

### 2. Cogerla

```bash
git switch main && git pull
git switch -c spec/007-detector-objetos
```

En el archivo de la spec, pon tu nombre en `owner` y `estado: en curso`. Haz commit, sube la rama y abre el PR **en borrador**, con el título `SPEC-007 · Detector de objetos en el navegador`.

**La rama subida es la reserva.** En cuanto está en GitHub, el tablero de los demás enseña la spec como cogida. Avisa también en el grupo.

### 3. Planificar

Lee la spec, los [fundamentos](specs/FUNDAMENTOS.md) y las partes del [contrato](specs/CONTRATO.md) que toca. Rellena «Plan y tareas» en la spec. Si algo de la spec no encaja, este es el momento de cambiarla.

### 4. Construir

Solo lo que está en «Entra». Trae `main` a tu rama a menudo:

```bash
git fetch origin && git merge origin/main
```

### 5. Cerrar

Repasa los criterios de aceptación uno a uno. Pasa las pruebas, el lint y la build. Pon `estado: hecha` en la spec, rellena la descripción del PR y márcalo como listo para revisar.

### 6. Revisar y mergear

Otro miembro del equipo lo revisa contra los criterios de aceptación, no contra sus gustos. Con una aprobación, **squash merge** y se borra la rama.

Una revisión no debería tardar más de media hora. Si nadie puede, dilo en el grupo y mergea con los criterios comprobados: en un hackathon es peor un PR parado que un fallo pequeño en `main`.

### Con Claude Code

| Comando | Qué hace |
| --- | --- |
| `/spec-coger 007` | Comprueba que está libre, crea la rama, la marca, la sube y prepara el PR en borrador |
| `/spec-cerrar` | Repasa los criterios uno a uno, pasa las comprobaciones y deja el PR listo para revisar |
| `/spec-nueva Título` | Crea una spec nueva con la plantilla y el siguiente número libre |

Entre medias, se le pide que implemente la spec; las reglas que sigue están en [AGENTS.md](AGENTS.md).

## Reglas

- **Una spec, una rama, un PR.** Nadie sube commits directamente a `main`.
- **`main` siempre arranca.** Si un merge lo rompe, arreglarlo va antes que cualquier otra cosa.
- **La spec manda.** Si lo que se construye se desvía de la spec, se cambia la spec en el mismo PR y se dice en la descripción. Código y spec no pueden contar cosas distintas.
- **El contrato es de todos.** Un cambio en [`specs/CONTRATO.md`](specs/CONTRATO.md) va en un PR aparte y pequeño, avisado en el grupo, y se mergea antes que nada.
- **PR pequeños.** Si una spec se alarga, pártela: lo que falta pasa a una spec nueva.
- **Atascado más de 45 minutos, se pregunta.** En el grupo, con lo que has probado.
- **Soltar una spec.** Si no puedes seguir, dilo, cierra el PR y borra la rama. Lo aprovechable se queda apuntado en el PR cerrado.

## Nombres

| Qué | Formato | Ejemplo |
| --- | --- | --- |
| Rama de spec | `spec/NNN-slug`, igual que el archivo | `spec/007-detector-objetos` |
| Rama que no es una spec | `docs/…`, `fix/…`, `contrato/…` | `contrato/nota-en-confirmaciones` |
| Título del PR | `SPEC-NNN · Título de la spec` | `SPEC-007 · Detector de objetos en el navegador` |
| Commits | `tipo(spec-NNN): qué cambia` | `feat(spec-007): filtra las detecciones a las clases del contrato` |

Tipos de commit: `feat`, `fix`, `test`, `docs`, `chore`.

## Specs nuevas y cambios

- **Falta una spec.** Cópiala de la [plantilla](specs/_plantilla.md) con el siguiente número libre y añádela a la lista de [`specs/README.md`](specs/README.md). Va en un PR pequeño aparte, para que el resto la vea pronto, o en el mismo PR si la coges tú en el momento.
- **Una spec está mal o se queda corta.** Si la tienes tú, cámbiala en tu rama. Si es de otro o está libre, coméntalo en el grupo antes de tocarla.
- **Los borradores** (`estado: borrador`) no se implementan tal cual: quien los coge completa primero el alcance y los criterios.

## Sin la herramienta `gh`

Todo se puede hacer desde la web de GitHub. Al subir la rama, GitHub enseña el botón «Compare & pull request»; en el desplegable del botón verde, «Create draft pull request».
