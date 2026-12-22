/// <reference types="vite/client" />

/**
 * Типізація змінних оточення фронтенду.
 *
 * Vite віддає клієнту лише змінні з префіксом VITE_ — це не примха,
 * а захист: без префікса будь-який секрет із оточення потрапив би
 * у бандл, доступний у браузері.
 *
 * Значення лежать у .env.example (комітиться) та .env.local (ні).
 */
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
