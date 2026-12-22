import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Конфігурація збирача фронтенду.
 *
 * strictPort: true — якщо 5173 зайнятий, Vite впаде з помилкою,
 * а не мовчки візьме 5174. Це навмисно: інакше половина команди
 * працює на одному порту, половина на іншому, і CORS-налаштування
 * бекенду перестають збігатися.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Без проксі refresh не працює: localhost:5173 і 127.0.0.1:3000 для браузера
    // різні сайти, а cookie з SameSite=Strict між різними сайтами не їде.
    // Вхід працював би, а після F5 користувача викидало б із системи
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
        // Бекенд ставить cookie з Path=/auth, бо бачить свої маршрути як /auth/...
        // А браузер ходить на /api/auth/..., і шлях /api/auth не починається з /auth,
        // тому cookie не надсилалась би. Проксі переписує шлях у Set-Cookie
        cookiePathRewrite: { "/auth": "/api/auth" },
      },
    },
  },
});
