import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: true,
    // En equipos lentos o con la suite completa en paralelo, las pruebas de
    // SectionManager renderizan 5 colecciones y pueden superar los 5s por defecto.
    testTimeout: 20000,
    hookTimeout: 20000,
    // El pool de forks por defecto agota la memoria del runner en CI; limitar
    // workers mantiene la suite verde sin cambiar el aislamiento por archivo.
    maxWorkers: 2,
    minWorkers: 1,
  },
});
