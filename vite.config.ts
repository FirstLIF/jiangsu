/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import monkey, { cdn, util } from 'vite-plugin-monkey';
import path from 'path';
import { viteStaticCopy } from 'vite-plugin-static-copy';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());

  return {
    build: {
      minify: env.VITE_ENV !== 'development',
    },
    plugins: [
      vue(),
      viteStaticCopy({
        targets: [
          {
            src: './src/assets/lumin.png', // 源文件
            dest: 'assets', // 复制到 dist/assets/
          },
        ],
      }),
      monkey({
        entry: 'src/main.ts',
        userscript: {
          name: 'js_spot_spider',
          description: '江苏电力现货市场数据爬取',
          namespace: 'lumin',
          author: 'huan.yu@lumin-ai.cn',
          match: ['https://www.jspec.com.cn/*'],
          resource: {
            epStyle: 'https://unpkg.com/element-plus@2.9.8/dist/index.css',
            luminLogo: `${env.VITE_SERVER_URL}/assets/lumin.png`,
          },
          grant: ['GM_getResourceText', 'GM_xmlhttpRequest'],
        },
        build: {
          fileName: 'jiangsu_spider.user.js',
          externalGlobals: {
            vue: cdn.unpkg('Vue', 'dist/vue.global.prod.js').concat(util.dataUrl(';window.Vue=Vue;')),
            'element-plus': cdn.unpkg('ElementPlus', 'dist/index.full.min.js'),
            axios: cdn.unpkg('Axios', 'dist/axios.min.js').concat(util.dataUrl(';window.Axios=axios;')),
            danfojs: cdn.unpkg('DanfoJS', 'lib/bundle.js').concat(util.dataUrl(';window.DanfoJS=dfd;')),
          },
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
    },
    test: {
      globals: true, // 允许像 jest 那样使用全局测试函数 (例如 `describe`, `it`)
      environment: 'jsdom', // 模拟浏览器环境
      coverage: {
        provider: 'v8', // 使用 v8 来生成覆盖率报告
        reporter: ['text', 'json', 'html'],
      },
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'], // 指定测试文件夹
    },
  };
});
