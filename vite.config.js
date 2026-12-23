import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('firebase/storage') || id.includes('@firebase/storage')) return 'firebase-storage';
          if (id.includes('firebase')) return 'firebase-vendor';
          if (id.includes('framer-motion')) return 'motion-vendor';
          if (id.includes('lucide-react')) return 'icons-vendor';
          if (id.includes('katex')) return 'katex-vendor';
          if (id.includes('pdfjs-dist')) return 'pdfjs-vendor';
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/') || id.includes('react-helmet-async')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
})
