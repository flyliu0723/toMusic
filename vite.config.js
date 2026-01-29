import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [
    vue(),
    nodePolyfills({
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    })
  ],
  server: {
    port: 8080,
    open: true,
    proxy: {
      // 网易云音乐代理
      '/netease': {
        target: 'http://music.163.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/netease/, '')
      },
      // 腾讯音乐代理
      '/tencent': {
        target: 'https://c.y.qq.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/tencent/, '')
      },
      // 酷狗音乐代理
      '/kugou': {
        target: 'http://mobilecdn.kugou.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/kugou/, '')
      },
      // 酷我音乐代理
      '/kuwo': {
        target: 'http://www.kuwo.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/kuwo/, '')
      },
      // meting-api 代理
      '/api': {
        target: 'https://api.injahow.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      // NCM API Enhanced 代理
      '/ncm': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ncm/, '')
      },
    }
  }
})
