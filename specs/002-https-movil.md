---
id: SPEC-002
titulo: La web por HTTPS en un móvil
estado: en curso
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

- Con despliegue automático desde `main`, lo mergeado se puede probar en el móvil sin que nadie haga nada. Es la opción recomendada.
- Con túnel, la URL suele cambiar cada vez salvo que se reserve un subdominio. Las etiquetas impresas aguantan el cambio porque el lector solo mira la ruta, pero la cámara del sistema abriría una URL muerta.
- Si la API guarda el estado en memoria o en un archivo, un servicio que se duerme o se reinicia lo pierde: conviene saberlo antes del ensayo. `POST /dev/reiniciar` lo deja como al principio.
- Para el día de la demo, tener un plan B sin wifi del recinto: datos del móvil o un punto de acceso propio.

### Propuesta para D2

- **Opción principal: Render.** Desplegar la web como sitio estático y FastAPI como servicio web gratuito. Ambos tendrían HTTPS y una URL estable, con despliegue automático desde `main`. Antes de confirmar esta opción, comprobar con Javier el acceso de Render al repositorio privado.
- **Durante la demo.** La API gratuita se duerme tras 15 minutos sin tráfico y puede tardar alrededor de un minuto en arrancar. Antes de empezar, abrir `/dev/camara` y comprobar que funcionan la vista previa y `GET /salud`.
- **Plan B: ngrok.** Servir la web y la API desde un portátil con el dominio HTTPS fijo asignado. El portátil debe permanecer encendido y conectado. Cloudflare Quick Tunnel sirve para pruebas puntuales de cámara y su URL cambia entre sesiones.
- **Antes de imprimir los QR.** Confirmar la URL definitiva y probarla en Safari de iPhone y Chrome de Android.

## Plan y tareas

- [ ] …
