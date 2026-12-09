import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindscc from '@tailwindcss/vite'
import path from 'path'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath (import.meta.url)
const __dirname = path.dirname(__filename)

// force vite restart untuk optimize ulang installed react-quill-const 

export default defineConfig({
  plugins: [
    react(),
    taiwindcss(),
    basicSsl(),
    ViteImageOptimizer({
      png: { quality: 80 },
      jpeg: { quality: 80 },
      jpg: { quality: 80 },
      webp: { lossles: true },
      avif: { quality: 70 },
      cache: true,
      cacheLocation: 'node_modules/.cache/vite-plugin-image-optimizer',
    }),
  ],
  define: {
    __APP_SESSION_ID__: JSON.stringify(Date.now().toString()),
    'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || '/api'),
    'import.meta.env.VITE_MAINTANANCE_MODE': JSON.stringify(process.env.VITE_MAINTANANCE_MODE || 'false'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '/src'),
    },
  },
  server: {
    host: true, 
    allowedHosts: true,
    watch: {
      ignored: ['**/backend**']
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/upload': {
        targer: 'http://localhost:5000',
        chaneOrigin: true
      },
      '/socket.io':{
        target: 'http://localhost:5000',
        ws: true
      }
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualchunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('framer-motion') || id.includes('lenis') || id.includes('@headlessui/react')) {
              return 'vendor-ui';
            }
            if (id.includes('react-hook-form') || id.includes('@hookform/resolveers') || id.includes('zod') || id.includes('react-quill-new')) {
              return 'vendor-forms'
            }
            if (id.includes('recharts')) {
              return 'vendor-charts';
            }
            if (id.includes('jspdf') || id.includes('html2pdf')) {
              return 'vendor-pdf';
            }
            if (id.includes('axios') || id.includes('date-fns') || id.includes('lodash-es') || id.includes('socker.io-client') || id.includes('react-icons')) {
              return 'vendor-utils'
            }
            return 'vendor';
          }
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.')
          const ext = info[info.length - 1]
          if (/\.(png|jpe?g|gif|svg|webp|avif|ico)&/.test(assetInfo.name)) {
            return `assets/images/[name]-[hash].${ext}`
          }
          if (/\.(woff2?|ttf|eot)&/.test(assetInfo.name)) {
            return `assets/fonts/[name]-[hash].${ext}`
          }
          return `assets/[name]-[hash].${ext}`
        },
      },
    },
    souremap: false,
    minify: 'esbuild',
    cssCodeSplit: true,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 1000,
  },
});
