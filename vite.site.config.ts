import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))

// The independent site is a single-file React application built from ./site.
// It shares the app's business logic and Imports CSS through ../src.
export default defineConfig({
  root: path.resolve(root, 'site'),
  publicDir: path.resolve(root, 'public'),
  plugins: [react(), viteSingleFile()],
  build: {
    target: 'es2020',
    outDir: path.resolve(root, 'website'),
    emptyOutDir: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
  },
})
