/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dirección de la API. Por defecto, http://localhost:8000. */
  readonly VITE_API_URL?: string;
  /** "1" para usar el mock en memoria con datos/semilla.json. */
  readonly VITE_API_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
