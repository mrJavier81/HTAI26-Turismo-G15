# I Hackathon de Tecnologías accesibles e Inclusivas

Hackathon pionero en España con el objetivo de resolver retos de inclusión en sectores productivos promoviendo la accesibilidad como palanca de innovación tecnológica y social

## Sector de Turismo

Partimos con el objetivo de facilitar la capacidad de desenvolverse con autonomía, comodidad y seguridad a personas ciegas, con baja visión, o con movilidad reducida, en entornos como habitaciones de hotel, donde es crucial que tengan a su disposición y a su alcance objetos de los que dependan y/o una organización de la habitación que les permita desplazarse sin obstáculos.

Tenemos como meta una habitación que recuerde sus estados y sepa identificar y avisar en caso de un cambio inesperado de organización en las etapas de preparación y limpieza de la habitación por parte del hotel. donde un objeto no está donde debería, perjudicando al usuario.

## Cómo trabajamos

El MVP se construye por specs: cada trozo de trabajo está descrito en [`specs/`](specs/README.md), con lo que hay que hacer y cómo se comprueba. Cada spec se coge, se hace en su rama y entra a `develop` por PR. Render despliega `develop` para las pruebas HTTPS y la versión validada pasa a `main` mediante un PR de entrega.

| Para | Lee |
| --- | --- |
| Ver qué hay que hacer y qué está libre | [specs/README.md](specs/README.md) y `node scripts/tablero.mjs --libres` |
| Coger una spec, ramas y PR | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Alcance del MVP, stack y reglas comunes | [specs/FUNDAMENTOS.md](specs/FUNDAMENTOS.md) |
| Tipos, etiquetas QR, rutas y API | [specs/CONTRATO.md](specs/CONTRATO.md) |
| La propuesta completa | [docs/MiSiX - Propuesta.md](docs/MiSiX%20-%20Propuesta.md) |
| Argumentos para el pitch | [docs/argumentos-pitch.md](docs/argumentos-pitch.md) |

## Demo por HTTPS

- [Web de MiSiX](https://misitio-web.onrender.com/)
- [API de MiSiX](https://misitio-api.onrender.com/) · [Comprobación de salud](https://misitio-api.onrender.com/salud)

Consulta [la guía de despliegue](docs/despliegue.md) para volver a publicar la web y la API.

## Arrancar en local

Necesitas **Node 22** o superior y **Python 3.11**. La API y la web se arrancan cada una en su terminal, desde la raíz del repo.

### API

```bash
cd api
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1 (PowerShell) o source .venv/Scripts/activate (Git Bash)
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

Queda en <http://localhost:8000>. Para comprobarla, abre <http://localhost:8000/salud>, que responde `{"estado":"ok"}`. La documentación interactiva está en <http://localhost:8000/docs>.

### Web

```bash
cd web
npm install
cp .env.example .env             # en Windows (PowerShell): Copy-Item .env.example .env
npm run dev
```

Queda en <http://localhost:5173>.

**Sin la API.** Pon `VITE_API_MOCK=1` en `web/.env` y vuelve a lanzar `npm run dev`. El cliente responde en memoria con [`datos/semilla.json`](datos/semilla.json).

### Modelo de detección

El detector de objetos usa YOLO26n de Ultralytics, que tiene licencia AGPL-3.0. Por eso no va en el repo ni lo cubre la licencia de MiSiX. Sin él, la app funciona, pero el detector avisa de que no se ha podido cargar.

Para generarlo hace falta Python. `ultralytics` instala PyTorch, así que la primera vez tarda. Desde la raíz del repo:

```bash
pip install ultralytics==8.4.220 onnx onnxslim
python -c "from ultralytics import YOLO; YOLO('yolo26n.pt').export(format='onnx', imgsz=640, simplify=True, nms=False, end2end=False)"
mkdir -p web/public/modelos      # en Windows (PowerShell): New-Item -ItemType Directory -Force web/public/modelos
mv yolo26n.onnx web/public/modelos/
rm yolo26n.pt
```

### Pruebas y lint

| Dónde | Pruebas | Lint | Build |
| --- | --- | --- | --- |
| `web/` | `npm test` | `npm run lint`: ESLint con reglas de accesibilidad y formato con Prettier. `npm run format` corrige el formato | `npm run build` |
| `api/` (con el entorno activado) | `pytest` | `ruff check .` | — |

# Autores  Grupo 15 - *Los Maldeanos*


- Saúl Conejo Mínguez: **[GitHub](https://github.com/saulcone) · [LinkedIn](https://www.linkedin.com/in/saul-conejo-minguez/) · [Portfolio](https://saulcone.github.io/)**
- Fabián Godoy Silvestre: **[GitHub](https://github.com/fabgs) · [LinkedIn](https://www.linkedin.com/in/fabian-godoy-silvestre/) · [Portfolio](https://fabgs.dev/es/)**
- José Joaquín Sánchez Brotons: **[GitHub](https://github.com/jjsbProjects) · [LinkedIn](https://www.linkedin.com/in/jossanbro/)**
- Javier Sánchez  Villaescusa: **[GitHub](https://github.com/mrJavier81)** · **[LinkedIn](https://www.linkedin.com/in/javier-s%C3%A1nchez-628279356/)**

---


