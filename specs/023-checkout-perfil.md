---
id: SPEC-023
titulo: "Check-out: guardar o borrar el perfil, y volver con él"
estado: en curso
owner: jose
prioridad: P1
area: web-huesped
estimacion: 3.5h
depende_de: [SPEC-005, SPEC-013]
integra_con: [SPEC-014, SPEC-019]
casos_de_uso: [CU-20, CU-49, CU-51, CU-52]
---

# SPEC-023 · Check-out: guardar o borrar el perfil, y volver con él

## Para qué

Es el tercer punto que las bases piden enseñar: cómo se conservan y se recuperan las preferencias para una futura estancia, si el huésped lo autoriza. Al irse, Lucía decide: guardar o borrar. Por defecto se borra. Si lo guarda, se guarda lo último que dejó en la habitación, y recibe un código para cargarlo la próxima vez.

Aunque sea P1, conviene hacerla: sin ella, este punto de las bases solo se puede contar.

Incluye la parte de API.

## Alcance

**Entra**

- API: `POST /estancias/{id}/checkout` y `POST /estancias/{id}/perfil/cargar`.
- `/huesped/checkout`:
  - Explica qué pasa con sus datos.
  - Dos opciones: «Borrar todo» (la marcada por defecto) y «Guardar mi perfil para la próxima vez».
  - Si guarda, abre una pantalla de resultado dedicada al código de vinculación `MS-…`, con copia, lectura completa, deletreo y vuelta al menú principal.
  - Si borra, confirma el borrado en su propia pantalla y ofrece volver al menú principal.
- Al vincular, Privacidad pide consentimiento para usar Mi Sitio durante la estancia. El check-out es el único momento en que se elige guardar el perfil para otra visita. La opción «Borrar mis datos ahora» aparece en Privacidad una vez aceptado el consentimiento. Ver [SPEC-013](013-huesped-vincular-privacidad.md).
- En `/huesped/vincular`, después de vincular una estancia nueva y aceptar Privacidad: «¿Tienes un código de vinculación?». Se puede cargar el perfil o continuar sin código.
- La estancia `est-vuelta` de la semilla (código `214002`) sirve para enseñarlo.

**No entra**

- Adaptar el perfil a una habitación distinta o en espejo (SPEC-024): aquí la habitación nueva es del mismo tipo.
- «¿Te dejas algo?» (CU-50).
- Exportar el perfil a un archivo.

## Criterios de aceptación

1. **Borrar.** Con «Borrar todo», la respuesta es el valor JSON `null` y no se conserva ningún perfil de esta salida.
2. **Guardar.** Con «Guardar», la respuesta trae un código de vinculación. La pantalla de resultado tiene título y foco propios, enseña el código en grande y lo lee carácter a carácter. Permite copiarlo y anuncia el resultado de la copia sin mover el foco. Desde esa pantalla se puede volver al menú principal.
3. **Se guarda lo que dejó.** El perfil guardado tiene cada objeto donde lo vio la última captura de entrada, no donde decía el perfil de casa.
4. **El hotel borra su copia.** Tras el check-out, la estancia está `finalizada`, y sus objetos personales y sus avisos ya no existen.
5. **El código caduca.** Vincular de nuevo con `214001` da 410, y la app dice «Esta estancia ha terminado».
6. **Por defecto, borrar.** Al abrir la pantalla, la opción marcada es «Borrar todo».
7. **Volver.** Tras vincular con `214002` y cargar el código de vinculación, el estado enseña los objetos del perfil en su sitio, «sin confirmar».
8. **Código incorrecto.** Un código de vinculación que no existe da 404 y la app lo dice sin perder la vinculación.
9. **Sin datos de más.** El perfil guardado solo contiene clase, origen, nivel, noche, zona y posición.
10. **Sin ver la pantalla.** El check-out y la carga se completan con VoiceOver y con TalkBack.
11. **Una sola decisión.** La primera visita a Privacidad permite aceptar o rechazar el uso durante la estancia. Ya vinculado, se puede volver a Privacidad y borrar los datos. El check-out es el único lugar que ofrece conservar el perfil.
12. **Ciclo completo.** Si se elige borrar, el resultado confirma el borrado y permite volver al menú principal. La vinculación de otra estancia comienza desde el rol Huésped. Si se omite la recuperación, la estancia sigue vinculada.

## Contrato

Implementa `POST /estancias/{id}/checkout` y `POST /estancias/{id}/perfil/cargar` del [contrato, §6](CONTRATO.md#perfil-y-check-out--p1-y-p2).

## Notas

- El código de vinculación es del huésped y vale para cualquier hotel: se guarda aparte de las estancias.
- Formato sugerido: `MS-` y seis caracteres sin los que se confunden al oído o a la vista (0 y O, 1 e I).
- Para deletrear el código de vinculación, usar los nombres en español de las letras, las cifras y el guion, separados por pausas de frase. Leer la Y como «i griega». La voz de la app usa el 65 % de su velocidad habitual para este anuncio. «Leer carácter por carácter» permite recorrer los nombres uno a uno al ritmo del lector de pantalla.
- No depende de SPEC-019: funciona con el perfil de la semilla y con lo que vean las capturas.
- **Lo que queda en las intervenciones.** La SPEC-005 dejó apuntado que, al cerrar, se guarda el checklist de la intervención con los objetos personales, y que el resumen de voz lo usa. El criterio 4 pide que tras el check-out no quede ningún objeto personal de la estancia: eso incluye los checklists guardados de sus intervenciones, no solo `perfil` y los objetos de la estancia. Ojo también con `POST /dev/reiniciar`, que debe seguir dejándolo todo como al principio.
- **Para el pitch.** El huésped que vuelve con su perfil es el argumento de fidelización: el turismo accesible es de los más fieles. Y es la tercera cosa que las bases piden mostrar («cómo podrían conservarse y recuperarse las preferencias para una futura estancia»). Ver `docs/mentoria-dxc.md`.

## Plan y tareas

- [x] **Flujo acordado.** Ajustar la 013 y la 023, separar el consentimiento del guardado, mostrar los resultados dentro de la ruta de check-out y eliminar el código en memoria al salir. «Código de estancia» identifica el de la reserva y «Código de vinculación» el `MS-…`. Verificar copia, foco, navegación al menú, reintento y opción de continuar sin código.

El criterio 1 usa la respuesta de borrado del contrato (§6). El código de la estancia caduca al salir. El código de vinculación solo se entrega al elegir «Guardar mi perfil para la próxima vez».

- [x] **Perfil que se guarda (3 y 9).** Partir de la referencia de la última captura de entrada fijada. Copiar únicamente clase, origen, nivel, noche, zona y posición. Probar el caso en que el huésped dejó un objeto en otra posición y comprobar los campos guardados.
- [x] **Finalizar la estancia (1, 2, 4 y 5).** Implementar el check-out en la API con el rol y código de la estancia. Si se pide guardar, conservar la copia por separado con un código de vinculación. En ambas opciones, finalizar la estancia y limpiar el perfil, objetos personales, avisos y datos personales de capturas y checklists. Probar las dos salidas, el 410 al volver a vincular y el reinicio de la semilla.
- [x] **Recuperar el perfil (7 y 8).** Implementar la carga en la estancia de vuelta y reproducir ambas operaciones en el mock. Probar `214001` → guardar → `214002`, las posiciones «sin confirmar» y que, tras un código erróneo (404), se puede reintentar en la misma estancia.
- [x] **Salida y vuelta en la web (2, 5–8).** Dar acceso al check-out desde el inicio del huésped, marcar «Borrar todo» por defecto y confirmar antes de finalizar. Al guardar, mostrar el código en grande y leerlo carácter a carácter. Ofrecer la carga al vincular la nueva estancia, respetando el consentimiento y conservando lo escrito si hay un error.
- [ ] **Verificación y cierre (1–10).** Cubrir API, mock y pantallas con pruebas automáticas. Pasar pruebas, lint, build y auditoría de accesibilidad. Recorrer las dos opciones con teclado, VoiceOver en iPhone y TalkBack en Android. Registrar en el PR cómo se ha verificado cada criterio y qué sigue pendiente.

## Avance y verificación

- El flujo actualizado pasó 596 pruebas de API, 404 de web, Ruff, lint y build. La auditoría hizo 1068 comprobaciones sin fallos. Verificó que la aceptación inicial carece de la elección de guardado y de la acción de borrado, que el diálogo de borrado sigue disponible al volver a Privacidad y que la copia del código de vinculación conserva el foco. Edge con la API local verificó el ciclo de guardar, volver al menú, vincular, reintentar, continuar sin código, recuperar y borrar. Queda la escucha en iPhone y Android.

- En la vista previa de Render, el guardado ya devuelve el código de vinculación. La prueba en Android detectó que TalkBack juntaba letras y que la voz de la app las decía demasiado rápido. El ajuste afecta al anuncio inicial, a «Volver a escuchar el código» y a la lectura del código al recorrer la pantalla.
- Tras el ajuste y la incorporación de la 020, pasaron 596 pruebas de API, 402 de web, Ruff, lint y build. La auditoría hizo 1038 comprobaciones sin fallos y verificó el anuncio inicial y la repetición del deletreo en `aria-live`. Falta escuchar el ajuste en los móviles.
- Después de detectar «ye» en una prueba de escucha, se cambió a «i griega» y se redujo la velocidad de la voz de la app. Las pruebas comprueban todos los caracteres admitidos, el orden al alternar letras y cifras y al repetir cifras, y que el anuncio inicial y el botón de repetición solicitan la misma velocidad. La auditoría de teclado y axe hizo 1061 comprobaciones sin fallos e incluyó el recorrido con el deletreo abierto. Para la prueba auditiva, escuchar primero con la voz de la app y después con la voz de la app apagada en TalkBack y VoiceOver. Comprobar que se distingue el guion, que la Y se oye como «i griega» cuando aparece y que cada cifra se puede anotar por separado. Abrir también «Leer carácter por carácter» y recorrer la lista.

- La API y el mock permiten guardar o borrar al salir y cargar el perfil al volver. En la web se llega desde «Finalizar mi estancia» y la carga se ofrece después de aceptar la privacidad de la nueva estancia.
- `api/tests/test_checkout.py` comprueba la respuesta de borrado, el código de vinculación, los campos guardados y su ubicación, la limpieza de la estancia, el 410 al volver a vincular, el 404 al cargar un código incorrecto y la vuelta con objetos «sin confirmar» (criterios 1–5 y 7–9).
- La auditoría con mock recorre el check-out y la vuelta con teclado. Comprueba la opción de borrado por defecto, el código visible y su anuncio carácter a carácter, el aviso al vincular con el código caducado, el reintento con el campo intacto y la confirmación de borrado (criterios 2, 5–8). Resultado local de la auditoría: 1033 comprobaciones sin fallos. También pasaron 561 pruebas de API, 394 de web, Ruff, lint y build.
- En Edge con la API real local se fijó una captura con una botella en el escritorio. Se comprobó la elección de borrado por defecto y el foco inicial en «Cancelar». Al guardar, se vio el código y el anuncio carácter a carácter en la región `aria-live`. El código de estancia anterior devolvió 410. En la nueva estancia, un código de vinculación erróneo devolvió 404 y conservó lo escrito. El código correcto recuperó la botella en el escritorio, pendiente de confirmar. La segunda salida, por borrado, devolvió JSON `null`.
- Queda el criterio 10 con VoiceOver en Safari de iPhone y TalkBack en Chrome de Android. En cada uno, vincular con `214001` y aceptar Privacidad. Desde el inicio, abrir «Finalizar mi estancia» y elegir guardar. En «Tu código de vinculación», escuchar, copiar el código y volver al menú principal. Elegir Huésped, vincular `214002`, aceptar Privacidad y cargar primero un código erróneo y luego el correcto. Finalizar la segunda estancia con el borrado por defecto y comprobar que la confirmación permite volver al menú. Usar una semilla recién iniciada en cada móvil.
- La 020 y la 023 comparten la fijación de entrada, el almacén y el mock. La referencia para el check-out se registra al final de la fijación. Si el huésped cambia el perfil desde entonces, incluida una acción «Deshacer» de la 020, se conserva esa elección para la próxima visita. El check-out llama a `borrar_avisos`, que en la 020 también elimina el historial de «Deshacer».
- Se combinaron ambas versiones en una copia temporal para verificar la API: 595 pruebas pasaron, incluido guardar tras «Deshacer», recuperar la posición elegida y comprobar que el aviso y su historial se eliminan al salir. Tras la fusión del PR #45 se incorporó `develop` a esta rama y se resolvió el conflicto del mock. Se conservaron «Deshacer» y el check-out, y el mock deja de ofrecer los avisos de estancias finalizadas.
- La carga devuelve 409 si la estancia ya tiene una intervención, para conservar la referencia de habitación. Los códigos de vinculación guardados duran lo que dura el almacén en memoria de la demo y se borran con `POST /dev/reiniciar`.
- El resultado del check-out solo conserva el código de vinculación en memoria mientras se muestra. Al recargar o dejar esa pantalla, se pierde esa copia. El código copiado o anotado sirve mientras el perfil siga en la API de la demo.
