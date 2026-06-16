/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// 默认构建为多文件（首屏只加载小主包，Plotly 懒加载）。
// 用 `--mode singlefile` 构建时，将 JS/CSS 全部内联进单个 dist/index.html，
// 可直接以 file:// 双击打开，无需本地服务器。
export default defineConfig(({ mode }) => {
  const singlefile = mode === 'singlefile'
  return {
    base: './',
    plugins: [react(), ...(singlefile ? [viteSingleFile()] : [])],
    build: {
      // Plotly 体积较大属预期，放宽告警阈值。
      chunkSizeWarningLimit: 2000,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  }
})
