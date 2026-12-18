import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const base = process.env.VITE_BASE_PATH ?? (mode === 'production' ? '/worldprint/' : '/');

  return {
    base,
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('world-atlas') || id.includes('d3') || id.includes('topojson')) {
              return 'vendor-map';
            }
            if (id.includes('node_modules/react')) return 'vendor-react';
            if (id.includes('dexie')) return 'vendor-data';
            return undefined;
          },
        },
      },
    },
  };
});
