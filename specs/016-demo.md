---
id: SPEC-016
titulo: "Demo: guion, habitación simulada y ensayo"
estado: en curso
owner: saul
prioridad: P0
area: demo
estimacion: 4h
depende_de: []
integra_con: [SPEC-002, SPEC-007, SPEC-015]
casos_de_uso: []
---

# SPEC-016 · Demo: guion, habitación simulada y ensayo

## Para qué

El jurado no va a leer el código: va a ver unos minutos de demo. Esta spec convierte lo construido en algo que se puede enseñar dos veces seguidas sin sustos, y se encarga de la entrega.

No es código, pero necesita dueño como cualquier otra. El guion y el material se pueden preparar desde el principio; los ensayos, cuando el bucle P0 funcione.

## Alcance

**Entra**

- `docs/demo.md`: el guion paso a paso. Quién hace de quién, qué se hace, qué se dice y qué se ve o se oye.
- La habitación simulada: qué mueble o qué mesa hace de cada zona, dónde va cada etiqueta, dónde están las zonas de paso.
- El material: los seis objetos, las etiquetas impresas, los puntos en relieve, una lámpara, dos móviles cargados.
- Decidir D3 de los [fundamentos](FUNDAMENTOS.md#decisiones-abiertas) y dejar `datos/semilla.json` como se va a enseñar.
- Dos ensayos completos y cronometrados.
- El plan B para cada cosa que puede fallar.
- El vídeo y la entrega.

**No entra**

- Las diapositivas del pitch, si se hacen aparte.

## Criterios de aceptación

1. **Guion.** `docs/demo.md` describe la demo paso a paso y cabe en el tiempo que da el hackathon.
2. **Objetos fiables.** Cada objeto de la demo se detecta en la habitación simulada, con la luz que habrá, en al menos cuatro de cinco fotos. El que no llegue se sustituye.
3. **Dos seguidos.** La demo se hace dos veces seguidas sin tocar código, usando `POST /dev/reiniciar` entre una y otra.
4. **Con la pantalla tapada.** La parte del huésped se ensaya sin mirar el móvil.
5. **Plan B.** `docs/demo.md` dice qué se hace si falla el detector, si falla la red y si falla un móvil, y cada plan se ha probado una vez.
6. **Formato de entrega.** Está comprobado en la web del hackathon qué hay que entregar (vídeo, repositorio, presentación, formulario).
7. **Entregado.** Todo subido antes de las 11:00 del lunes 30 de noviembre. El plazo acaba a las 13:00.

## Contrato

Puede cambiar `datos/semilla.json`. Si cambia nombres de zonas u objetos, avisa: hay pruebas que los usan.

## Notas

- El guion de la propuesta habla de un neceser, que no es una clase del detector. En la demo, lo que Lucía mueve es el cepillo de dientes o el vaso.
- El momento que más convence es el bloqueo: dejar la botella fuera de su sitio y enseñar que la app no deja cerrar.
- Guion mínimo con solo P0: vincular y privacidad, captura de entrada, mover dos objetos, captura de salida con un movido y un bloqueo, recolocar, cerrar, y el huésped escanea la puerta y oye el aviso.
- Plan B habitual: si falla el detector, «Añadir objeto» y «Hecho» a mano; si falla la red, el vídeo grabado.
- Ideas del ponente para el pitch, en [la transcripción](../docs/claude_transcipcion_ideas.md#consejos-para-el-pitch).

## Plan y tareas

- [ ] …
