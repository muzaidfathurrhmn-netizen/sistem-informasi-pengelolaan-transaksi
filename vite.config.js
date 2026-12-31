import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VERCEL
    ? '/'
    : '/sistem-informasi-pengelolaan-transaksi/',
  plugins: [react()],
  preview: {
    allowedHosts: ['arus-digital.up.railway.app'],
  },
})