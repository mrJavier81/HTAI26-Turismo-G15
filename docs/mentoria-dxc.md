# Mentoría con DXC: qué nos llevamos y qué hacemos hasta la entrega

29 de noviembre de 2026. Enseñamos la app (huésped con TalkBack y personal de limpieza) y preguntamos por la valoración. Este documento resume lo que dijo la mentora y cómo cambia el trabajo que queda.

## En una frase

**El pitch pesa más que el código y la memoria.** Vamos bien encaminados. Lo que queda es terminar dos o tres funciones que se vean, medir el tiempo del personal, hacer una memoria corta y visual, y ensayar un pitch que venda Mi Sitio a un hotel.

## Lo que dijo la mentora

| Tema | Lo que dijo | Qué hacemos |
| --- | --- | --- |
| **Probar sin usuarios ciegos** | «Hubiese sido un puntazo», pero haberlo probado sin mirar, con VoiceOver y TalkBack, está bien | Lo decimos tal cual: «probado con VoiceOver y TalkBack sin mirar la pantalla». Nunca «probado con usuarios ciegos» |
| **El personal** | Les va a gustar que hayamos pensado en el huésped y en limpieza. Al hotel le importa que no sea caro y que no añada tiempo: 15 minutos más por habitación no les interesa; uno o dos, sí | **Medir con cronómetro** cuánto tardan las dos capturas y cuántos toques hacen falta, y repetirlo en el pitch |
| **Personal con discapacidad** | Le gustó que la app del personal también sea accesible | Mencionarlo en el pitch en una frase |
| **Cuatro zonas** | Bien así: nadie espera 500 muebles | Nada |
| **Cómo se valora** | Más peso al pitch. El jurado no tendrá tiempo de leer todas las memorias a fondo | La memoria, **breve y visual**: por apartados, con un resumen al principio de cada uno |
| **El pitch** | Venderlo, no explicarlo. Sin hablar de código: «al hotel no le importa cómo lo has desarrollado». Teatrillo (huésped y limpieza) o vídeo de la app de fondo, a nuestra elección | Guion orientado al hotel: problema, solución, poco tiempo extra, coste bajo, privacidad, se lleva a otros destinos |

## Lo que sabemos de la entrega

| Cuándo | Qué |
| --- | --- |
| **Lunes 30, 13:00** | Zip con el código, la documentación y el material adicional |
| **Lunes 30, 17:00** | Opcional: vídeos **sin voz** (como mucho, música), diapositivas, foto |
| **Martes 1 de diciembre** | Pitch de **3 minutos exactos**, en vivo y **sin leer**, en el Parque Científico de Alicante |

El jurado tiene mucho peso de accesibilidad y baja visión (Banco Sabadell, Tothom, CORA, Fundación Retiluz), impacto social (Sequoia Pro, DXC, Aguas de Alicante), calidad de software (ITI, LynxView, UA) y negocio (Gusta Studio, Parque Científico). Visit Benidorm busca ideas **replicables en otros destinos**.

Dos consecuencias:

- **El vídeo va sin voz y la app se basa en lo que se oye.** El vídeo lleva subtítulos con lo que dice la app, y en el pitch contamos en voz alta lo que pasa en él: puede haber personas en el jurado que no lo vean.
- **Las afirmaciones se van a mirar con lupa.** Solo decimos lo comprobado.

## Prioridades de desarrollo hasta el lunes a las 10:00

A las **10:00 del lunes se congela el código**: lo que no esté fusionado en `develop` no entra en el zip ni en el vídeo.

Las bases piden que el prototipo enseñe tres cosas. Hoy cubrimos dos:

| Lo que piden las bases | Cómo vamos |
| --- | --- |
| Cómo se registran las ubicaciones que quiere el huésped | Hecho: captura de entrada y «lo que deja el huésped manda» |
| Cómo el personal las consulta y recupera la habitación tras una limpieza o reparación | Hecho para limpieza |
| Cómo se conservan y recuperan las preferencias para otra estancia | **Falta: SPEC-023** |

Orden propuesto. Las cuatro primeras se pueden hacer a la vez, una por persona:

| | Spec | Horas | Por qué |
| --- | --- | --- | --- |
| 0 | ~~Cerrar SPEC-014~~ | — | Hecho en este mismo PR: probada en los móviles. Desbloquea SPEC-017 |
| 1 | **SPEC-023** Check-out: guardar o borrar el perfil, y volver con él | 3,5 | Lo que falta de las bases. Es el argumento de fidelización |
| 2 | **SPEC-021** Zonas de paso: detección de obstáculos | 2,5 | Seguridad (tropiezos y caídas) y personas con movilidad reducida. Muy visual: una silla en el paso y no deja cerrar |
| 3 | **SPEC-017** «¿Qué hay aquí?» y «¿Dónde está…?» | 3 | Autonomía del huésped, que es lo que más mirará la parte del jurado experta en baja visión |
| 4 | **SPEC-016** Entrega: memoria, vídeo y pitch | 6 | Lo que de verdad se valora. En paralelo con las demás |
| 5 | SPEC-019 Perfil desde casa | 4 | Solo si sobra tiempo. El reto habla de «elegir al reservar», pero se puede contar en el pitch |

**No se hacen antes de la entrega:** SPEC-018, 020, 022, 024, 025, 026 y 027. Se pueden nombrar en el pitch como siguientes pasos.

## Cambios en las specs

- **SPEC-016** pasa de «demo en vivo con ensayo» a **«Entrega: memoria, vídeo y pitch»**: memoria breve y visual, zip, tiempo del personal medido, vídeo sin voz con subtítulos y pitch de 3 minutos ensayado. Se cambia en su rama, `spec/016-demo`.
- **SPEC-023**: una nota sobre los checklists guardados en las intervenciones, que también llevan objetos personales y hay que borrar en el check-out (lo dejó pendiente la SPEC-005).
- **SPEC-014** pasa a `hecha`: el equipo confirma que está probada en los móviles, y los recorridos de SPEC-015 cubren lo que tenía pendiente.
- Las demás specs sin hacer no necesitan cambios.

## Calendario

| Cuándo | Qué |
| --- | --- |
| Domingo, tarde y noche | SPEC-023, 021 y 017 en paralelo. Borrador de la memoria y del guion del pitch. Habitación simulada montada y objetos probados |
| Lunes, 10:00 | Congelación del código. Una persona abre el PR de release de `develop` a `main` |
| Lunes, 10:00–12:00 | Grabar el tiempo del personal y las capturas para la memoria. Generar el zip y probarlo descomprimido |
| **Lunes, 13:00** | **Zip entregado** (objetivo: 12:00) |
| Lunes, tarde | Montar el vídeo con subtítulos. Ensayos del pitch |
| **Lunes, 17:00** | **Vídeo y diapositivas entregados** |
| Martes, mañana | Último ensayo y pitch |

## Lo que queda por preguntar a la organización

- ¿El sonido de la propia app (VoiceOver, la voz de la app) cuenta como «voz» en el vídeo? Mientras no lo sepamos, subtítulos.
- ¿Dónde se sube el zip? Dijeron que crearían una carpeta.
