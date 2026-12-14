import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Static SPA build: all asset URLs are relative (base: './'),
// so dist/ can be opened from any folder or served from any path.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1600,
  },
  server: {
    // слушать на всех интерфейсах (127.0.0.1, localhost, LAN, IPv6)
    host: true,
    // явно зафиксировать порт
    port: 5173,
    // не уходить на 5174, 5175... если 5173 занят — падать с понятной ошибкой
    strictPort: true,
    // открыть браузер автоматически после старта
    open: true,
    // на всякий случай — HMR через тот же порт (для работы в LAN/на телефоне)
    hmr: {
      protocol: 'ws',
      host: 'localhost',
    },
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
    open: true,
  },
});