---
id: SPEC-002
titulo: La web por HTTPS en un móvil
estado: hecha
owner: Jossanbro
prioridad: P0
area: infra
estimacion: 1.5h
depende_de: [SPEC-001]
integra_con: []
casos_de_uso: []
---

# SPEC-002 · La web por HTTPS en un móvil

## Para qué

Los navegadores solo dan acceso a la cámara en HTTPS. Abrir `http://192.168.x.x` desde el móvil no vale: ni el lector de QR ni las fotos funcionarían. Hasta que esto esté, nadie puede probar su parte en un teléfono de verdad.

También fija la URL que irá impresa en las etiquetas.

## Alcance

**Entra**

- Decidir D2 de los [fundamentos](FUNDAMENTOS.md#decisiones-abiertas): desplegar web y API, o servirlas desde un portátil con un túnel HTTPS.
- Dejarlo montado y con la URL apuntada en el README.
- Página `/dev/camara`: pide la cámara trasera y enseña la imagen. Sirve para comprobar permisos en cada móvil.
- `docs/despliegue.md`: cómo volver a desplegar y qué variables de entorno hacen falta.

**No entra**

- Dominio propio, entornos de preproducción, integración continua.
- Base de datos externa (depende de D1, SPEC-003).

## Criterios de aceptación

1. **iPhone.** En Safari, la URL abre la web por HTTPS y `/dev/camara` enseña la cámara trasera tras aceptar el permiso.
2. **Android.** Lo mismo en Chrome.
3. **Web y API se hablan.** Desde el móvil, la web desplegada recibe `{ "estado": "ok" }` de `GET /salud` y lo enseña en `/dev/camara`.
4. **Repetible.** Otro miembro del equipo vuelve a desplegar siguiendo `docs/despliegue.md` en menos de diez minutos.
5. **URL fija.** La URL base está en el README y no cambia entre despliegues.
6. **Sin secretos en el repo.** Las claves y variables están en el proveedor o en `.env`, y documentadas en `.env.example`.

## Contrato

Expone la URL base de la web y la de la API. SPEC-008 usa la primera para generar las etiquetas.

## Notas

- Con despliegue automático desde `develop`, lo mergeado se puede probar en el móvil sin que nadie haga nada. Es la opción recomendada.
- Con túnel, la URL suele cambiar cada vez salvo que se reserve un subdominio. Las etiquetas impresas aguantan el cambio porque el lector solo mira la ruta, pero la cámara del sistema abriría una URL muerta.
- Si la API guarda el estado en memoria o en un archivo, un servicio que se duerme o se reinicia lo pierde: conviene saberlo antes del ensayo. `POST /dev/reiniciar` lo deja como al principio.
- Para el día de la demo, tener un plan B sin wifi del recinto: datos del móvil o un punto de acceso propio.

### Decisión D2

El equipo ha elegido Render para la web estática y FastAPI, con HTTPS y despliegue automático desde `develop`. Render ya tiene acceso al repositorio privado. La versión validada se promueve a `main` por PR. Los pasos están en [Despliegue HTTPS en Render](../docs/despliegue.md).

### Operación de la demo

- **Durante la demo.** La API gratuita se duerme tras 15 minutos sin tráfico y puede tardar alrededor de un minuto en arrancar. Antes de empezar, abrir `/dev/camara` y comprobar que funcionan la vista previa y `GET /salud`.
- **Plan B: ngrok.** Servir la web y la API desde un portátil con el dominio HTTPS fijo asignado. El portátil debe permanecer encendido y conectado. Cloudflare Quick Tunnel sirve para pruebas puntuales de cámara y su URL cambia entre sesiones.
- **Antes de imprimir los QR.** Confirmar la URL definitiva y probarla en Safari de iPhone y Chrome de Android.

## Plan y tareas

- [x] Confirmar D2 con el equipo: verificar el acceso de Render al repositorio privado y dejar ngrok preparado como respaldo.
- [x] Configurar la web estática y el servicio FastAPI desde la raíz del repositorio para conservar el acceso a `datos/semilla.json`. Usar `VITE_API_URL` con la URL HTTPS de la API y `VITE_API_MOCK=0`. Configurar la reescritura de rutas de la web a `index.html` y probar la apertura directa de `/dev/camara`.
- [x] Completar `BancoCamara` en la ruta existente. Pedir la cámara trasera al pulsar un botón, mostrar el vídeo local, anunciar los estados y errores de permiso, y detener las pistas al parar o salir de la pantalla.
- [x] Mostrar el resultado de `GET /salud` en `/dev/camara` mediante el cliente existente. Permitir reintentar si la API tarda en arrancar o falla la conexión.
- [x] Documentar las URLs en el README y los pasos en `docs/despliegue.md`. Revisar que las variables necesarias estén en `.env.example` y que las credenciales queden fuera del repositorio.
- [x] Comprobar vídeo, permisos y salud en Safari de iPhone y Chrome de Android, y recorrer la pantalla con teclado. Verificar que otra persona puede redesplegar en menos de diez minutos y que la URL se mantiene. Pasar pruebas, lint y build antes de marcar la spec como hecha y solicitar revisión.

## Validación de cierre

- Render sirve `/dev/camara` por HTTPS y la API pública devuelve `{"estado":"ok"}`. Jossanbro confirmó que la cámara funciona en la web.
- El 29 de noviembre, Saúl confirma que la web funciona por HTTPS en los móviles con la cámara y `GET /salud`, y da la spec por cerrada. Las pruebas, el lint y la build pasan en `develop` (309 pruebas en la web y 497 en la API).
- Los recorridos de la SPEC-015, hechos sobre Render en un iPhone con VoiceOver y en un Android con TalkBack, usan este mismo despliegue.
