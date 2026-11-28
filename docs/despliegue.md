# Despliegue HTTPS en Render

## Servicios activos en Render

| Servicio | Tipo | Rama | URL |
| --- | --- | --- | --- |
| `misitio-web` | Static Site | `develop` | [Web](https://misitio-web.onrender.com/) · [Prueba de cámara](https://misitio-web.onrender.com/dev/camara) |
| `misitio-api` | Web Service de FastAPI, plan Free | `develop` | [URL base de la API](https://misitio-api.onrender.com/) · [Comprobación de salud](https://misitio-api.onrender.com/salud) |

## Primer despliegue

Render tiene autorizada la integración de GitHub para `mrJavier81/HTAI26-Turismo-G15`. Crea los dos servicios en el mismo espacio de trabajo y vincúlalos a `develop`, con despliegue automático. En ambos deja vacío **Root Directory**, porque la web y la API necesitan acceder a `datos/semilla.json` desde la raíz del repositorio.

### API

Crea un **Web Service** con entorno Python y plan **Free**. Render proporciona `PORT` automáticamente a `misitio-api`.

| Campo | Valor |
| --- | --- |
| Build Command | `pip install -r api/requirements.txt` |
| Start Command | `uvicorn app.main:app --app-dir api --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/salud` |

Cuando acabe el primer despliegue, abre la URL HTTPS de la API con `/salud` al final. Debe devolver `{"estado":"ok"}`.

### Web

Crea un **Static Site** con esta configuración. Añade las variables `VITE_*` en **Environment** de `misitio-web` antes de compilar.

| Campo | Valor |
| --- | --- |
| Build Command | `npm --prefix web ci && npm --prefix web run build` |
| Publish Directory | `web/dist` |
| `NODE_VERSION` | `24.21.0` |
| `VITE_API_URL` | `https://misitio-api.onrender.com` |
| `VITE_API_MOCK` | `0` |

En **Redirects/Rewrites**, añade una regla **Rewrite** de `/*` a `/index.html`. Los valores `VITE_*` son públicos y se compilan en la web. Las credenciales se guardan en Render o en el `.env` local ignorado por Git.

## Volver a desplegar

Los cambios en `develop` disparan otro despliegue. Para repetirlo manualmente, abre cada servicio y elige **Manual Deploy → Deploy latest commit**. Si cambia `VITE_API_URL`, vuelve a compilar y desplegar la web. Conserva los mismos servicios para mantener las URLs.

## Comprobación desde el móvil

1. Abre directamente `/dev/camara` en la URL HTTPS de la web, en Safari de iPhone y en Chrome de Android.
2. Activa la cámara, acepta el permiso y comprueba la vista previa. Apágala y repite la prueba denegando el permiso.
3. Comprueba que la pantalla muestra `{"estado":"ok"}`. Si la API estaba en reposo, espera a que arranque y usa el botón de reintento.
4. Pide a otra persona del equipo que repita el despliegue en menos de diez minutos. Anota las URLs confirmadas en el README antes de imprimir los QR.
