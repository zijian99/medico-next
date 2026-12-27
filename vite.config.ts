import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const srcDir = decodeURIComponent(
  new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': srcDir,
    },
  },
  build: {
    // 生产产物不发布 source map，避免源码与内部逻辑暴露
    sourcemap: false,
    rollupOptions: {
      output: {
        // chunk 命名不带第三方库名，降低指纹暴露面
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'runtime';
          }
          return undefined;
        },
      },
    },
  },
});
