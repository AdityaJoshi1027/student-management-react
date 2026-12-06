import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves this project from a subpath
  // (https://<user>.github.io/<repo>/), so asset URLs must be prefixed with the
  // repository name. Without this the built index.html requests
  // /assets/index-xxx.js instead of /student-management-react/assets/... and the
  // deployed site shows a blank page.
  //
  // `npm run dev` ignores `base` for local URLs, so this does not affect
  // development.
  base: '/student-management-react/',
  plugins: [react()],
})
