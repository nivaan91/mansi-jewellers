import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/mansi-jewellers/' : '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'cb6e633b-08bf-48ab-b2dd-aac0d48861ab--5173.westus3.adcproxy.io',
    ],
  },
})
