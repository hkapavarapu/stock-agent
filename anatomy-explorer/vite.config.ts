import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // The bundle is mostly three.js, and the scene needs all of it before the
    // first frame. Splitting it would only add a round trip in front of a blank
    // canvas, so the default 500kB warning is not a useful signal here.
    chunkSizeWarningLimit: 1400,
  },
})
