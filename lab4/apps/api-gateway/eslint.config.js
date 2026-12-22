import base from "../../packages/config/eslint.config.js";

export default [
  ...base,
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
      },
    },
    rules: {
      // Nest читає типи параметрів конструктора з метаданих (DI), тож клас
      // у конструкторі МУСИТЬ лишатись звичайним імпортом. Правило, яке
      // пропонує "import type", тут зламало б впровадження залежностей.
      "@typescript-eslint/consistent-type-imports": "off",
    },
  },
];
