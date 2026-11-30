---
id: SPEC-013
titulo: "Huésped: vincular la estancia, consentimiento y privacidad"
estado: hecha
owner: javi
prioridad: P0
area: web-huesped
estimacion: 3h
depende_de: [SPEC-001]
integra_con: [SPEC-003, SPEC-014]
casos_de_uso: [CU-13, CU-19, CU-53]
---

# SPEC-013 · Huésped: vincular la estancia, consentimiento y privacidad

## Para qué

Lucía recibe un código de seis cifras con su reserva. Lo introduce, sin crear cuenta, y su móvil queda unido a su estancia. Antes de nada, la app le explica en voz alta qué se guarda, quién lo ve y cuánto tiempo, y ella decide.

La privacidad es una condición imprescindible del reto. Esta pantalla es donde se enseña.

## Alcance

**Entra**

- `/huesped/vincular`: campo para el código de seis cifras. También vale llegar con `?codigo=214001` en la URL.
- La estancia vinculada se guarda en el dispositivo y el cliente manda el código en `X-Codigo-Estancia`.
- `/huesped/privacidad`:
  - Qué guardamos, qué no, quién lo ve y cuánto tiempo, en lenguaje llano.
  - Botón «Escuchar» que lo lee entero.
  - Al vincular, «Aceptar y continuar» o «No acepto». La elección de conservar el perfil se hace al finalizar la estancia ([SPEC-023](023-checkout-perfil.md)).
  - Al volver desde el inicio con el consentimiento ya aceptado, «Borrar mis datos ahora», con confirmación.
- Enlace a privacidad siempre a mano desde el inicio del huésped.

**No entra**

- El inicio del huésped (SPEC-014).
- Activar el servicio en la reserva (CU-12): el código viene dado.
- Exportar el perfil.

## Criterios de aceptación

1. **Vincular.** Con `214001`, la app vincula y lleva a privacidad la primera vez.
2. **Código incorrecto.** Con un código que no existe, el error dice qué ha pasado y cómo arreglarlo: «Ese código no existe. Revisa las seis cifras del mensaje de tu reserva». Se anuncia, queda unido al campo y el foco vuelve al campo, que conserva lo escrito.
3. **Campo cómodo.** El campo tiene etiqueta visible, teclado numérico y admite pegar y autocompletar el código. Una vez vinculado, la app no lo vuelve a pedir.
4. **Se recuerda.** Al cerrar y volver a abrir la app, sigue vinculada.
5. **Qué dice.** La pantalla de privacidad dice, como mínimo:
   - que no se guarda el tipo de discapacidad ni ningún dato de salud;
   - que las fotos de la habitación no salen del móvil del personal;
   - que limpieza y mantenimiento no ven su nombre;
   - que sus datos se borran al hacer el check-out, salvo que elija guardarlos.
6. **Consentir.** Sin aceptar no se pasa al inicio. Si no acepta, la app se desvincula y lo dice.
7. **Consentimiento de la estancia.** La aceptación se guarda en el servidor. Guardar el perfil para otra visita se decide solo al finalizar.
8. **Borrar.** «Borrar mis datos ahora» pide confirmación en un diálogo accesible; al confirmar, borra, desvincula y dice «Tus datos se han borrado».
9. **Sin ver la pantalla.** Todo el recorrido se completa con VoiceOver y con TalkBack.
10. **Con baja visión.** Al 200 % de zoom no hay scroll horizontal ni texto cortado.

## Contrato

Consume `POST /estancias/vincular`, `PUT /estancias/{id}/consentimiento` y `DELETE /estancias/{id}/datos`.

Expone la estancia vinculada (leerla, guardarla, borrarla) para el resto de pantallas del huésped. Sin estancia vinculada, las pantallas de la estancia redirigen a `/huesped/vincular`. El resultado del check-out puede verse tras desvincularse hasta volver al menú.

## Notas

- El texto sale de las tablas de privacidad de [la propuesta](../docs/Mi%20Sitio%20-%20Propuesta.md#privacidad-y-qué-ve-cada-rol), pero reescrito para oírse: frases cortas, una idea por frase.
- `autocomplete="one-time-code"` e `inputmode="numeric"` en el campo.
- El diálogo de confirmación: elemento `<dialog>`, foco dentro al abrir y de vuelta al botón al cerrar.
- «Escuchar» usa la voz de SPEC-014. Hasta entonces, vale llamar a `speechSynthesis` directamente.

### Decisiones al coger la spec

- **La frase del código incorrecto la da el servidor.** Las frases para el huésped salen de la API, así que el 404 de `POST /estancias/vincular` pasa a decir la del criterio 2. La web enseña el `detail` que recibe.
- **El texto de privacidad vive en la web.** Es texto fijo de la pantalla, como el de los botones; la regla de que la web no compone frases va por las que se arman con datos (posiciones, avisos). Moverlo al servidor pediría un endpoint nuevo y un cambio de contrato.
- **Entrar en `/huesped/…` fija el rol `huesped`.** Así funciona llegar con `?codigo=` sin pasar por la portada: sin `X-Rol`, la API responde 401.
- **Con `?codigo=` vincula sola.** El enlace de la reserva ya es la acción de la persona; si el código falla, se ve el error en el campo.
- **«Parar» junto a «Escuchar»**, para cortar la lectura sin esperar a que acabe. Sale solo con la voz de la app activada: con el lector de pantalla, se para con sus propios gestos.

### Sobre SPEC-014

La 013 se apoya en la rama de SPEC-014 (`spec/014-huesped-puerta-avisos-voz`), que trae la voz y el inicio.

- **El inicio saca su estancia él solo.** SPEC-014 la pide con `POST /estancias/vincular` y el código guardado, sin tocar `api/sesion.ts`. La 013 guarda además la estancia en el móvil para saber su id y el consentimiento: lo usan la guardia y privacidad.
- **El enlace a privacidad es el botón «Privacidad» del inicio** de SPEC-014. La 013 no añade otro en la cabecera; desde privacidad, «Volver a tu habitación» lleva al inicio cuando ya se ha aceptado.
- **«Escuchar» y los anuncios usan `decir` de SPEC-014**, y «Parar», `callar`. Los errores van por la región urgente. El error del diálogo de borrar se anuncia con `role="alert"` dentro del diálogo, porque con el diálogo abierto lo de fuera es inerte.
- **La pregunta de la voz sale en privacidad** si aún no se ha respondido. Es la primera pantalla tras vincular y, sin respuesta, la voz de la app está apagada: «Escuchar» no se oiría sin lector de pantalla. Una vez respondida, el inicio ya no la hace.
- **Al borrar los datos o no aceptar, se llama a `olvidarHuesped()`** de `huesped/memoria.ts`, para que el móvil no guarde la marca del último aviso ni el último estado conocido.

## Plan y tareas

La SPEC-023 actualiza el consentimiento inicial y la vuelta a Privacidad. Sus comprobaciones de teclado y en móvil se registran en la 023.

- [x] **Sesión.** `web/src/api/sesion.ts` guarda, además del código, la `Estancia` vinculada (id, habitación y consentimiento), y ofrece leerla, guardarla y `desvincular()`, que lo borra todo. Hook `useEstanciaVinculada()`. Pruebas: se recuerda al recargar y desvincular borra código y estancia (criterios 3 y 4).
- [x] **Frase del código incorrecto.** El 404 de `POST /estancias/vincular` dice «Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.» en la API, en su prueba y en el mock (criterio 2). No cambia el contrato.
- [x] **Mock.** Respuestas fijas para `consentimiento` y `borrarDatos`, sin lógica.
- [x] **Guardia de `/huesped/…`.** Un marco para las rutas del huésped que fija el rol `huesped` y redirige: sin estancia, a `/huesped/vincular`; sin consentimiento aceptado, a `/huesped/privacidad`. La decisión es una función pura con pruebas (criterios 1 y 6).
- [x] **`/huesped/vincular`.** Campo con etiqueta visible, `inputmode="numeric"`, `autocomplete="one-time-code"`; quita los espacios al pegar. Con `?codigo=` lo rellena y vincula solo. El error se pinta unido al campo (`aria-describedby`, `aria-invalid`), se anuncia y devuelve el foco al campo sin borrar lo escrito. Si ya está vinculado, no lo vuelve a pedir (criterios 1, 2 y 3).
- [x] **`/huesped/privacidad`.** Qué guardamos, qué no, quién lo ve y cuánto tiempo, con `<h2>` y frases cortas (criterio 5, con una prueba sobre el HTML). «Escuchar» y «Parar» con la voz de SPEC-014 (`decir` y `callar`), y la pregunta de la voz si aún no se ha respondido. «Aceptar y continuar» y «No acepto», que desvincula y lo dice (criterios 6 y 7). Al volver con la estancia vinculada y el consentimiento aceptado, «Borrar mis datos ahora» con `<dialog>`, el foco dentro al abrir y de vuelta al cerrar; al confirmar, borra, desvincula y dice «Tus datos se han borrado» (criterio 8).
- [x] **Sobre la rama de SPEC-014.** Traer su rama; olvidar su marca y su último estado al desvincular; usar su voz; su botón «Privacidad» del inicio en lugar de un enlace en la cabecera.
- [x] **Comprobar en el navegador.** Recorrido entero en Edge a 320 px y con la letra al 200 %: guardia, error, vincular, `?codigo=`, pregunta de la voz, «Escuchar», aceptar, «No acepto», diálogo con Escape y borrado. Orden y foco visible con teclado (criterio 10).
- [x] **Comprobaciones del repo.** `npm run build`, `npm test`, `npm run lint`, `pytest`, `ruff check .` y `ruff format --check .`.
- [x] **VoiceOver y TalkBack** en móvil, el recorrido entero (criterio 9). En los mismos móviles, sin lector: teclado numérico, pegar y autocompletar el código, y la voz de la app por el altavoz. Lo hace Javier.
