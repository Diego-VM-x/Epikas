import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
  },
  build: {
    // Source maps válidos para los bundles grandes: Lighthouse los pide y
    // facilitan depurar incidencias en producción sin costo en tiempo de ejecución.
    sourcemap: true,
    minify: true,
    rollupOptions: {
      output: {
        inlineDynamicImports: false,
        manualChunks: {
          vendor: ["react", "react-dom", "lucide-react"],
          // Firebase aparte: solo pesa al autenticar; no bloquea el primer render.
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore"],
          chart: ["recharts", "d3-shape", "d3-scale", "d3-timer"],
          motion: ["framer-motion", "motion", "@dnd-kit/core", "@dnd-kit/sortable"],
          admin: ["src/components/admin/AdminApp.tsx"],
          cart: [
            "src/components/seleccion/CarritoPanel.tsx",
            "src/components/seleccion/FavoritosPanel.tsx",
            "src/contexts/CartContext.tsx",
          ],
          pages: ["src/pages/PoliticaPrivacidad.tsx", "src/pages/TerminosCondiciones.tsx"],
        },
      },
    },
  },
  optimizeDeps: {
    include: ["react", "react-dom", "lucide-react"],
    exclude: ["recharts", "framer-motion"],
  },
});
