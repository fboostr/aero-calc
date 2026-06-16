/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base 用相对路径，便于部署到 GitHub Pages 子路径或任意静态主机。
// 配合 HashRouter，无需服务端改写规则。
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Plotly 被懒加载为独立 chunk，其体积较大属预期，放宽告警阈值。
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
