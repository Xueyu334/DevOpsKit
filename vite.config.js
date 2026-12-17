import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import viteCompression from 'vite-plugin-compression'
import ElementPlus from 'unplugin-element-plus/vite'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // 根据当前工作目录中的 `mode` 加载 .env 文件
  const env = loadEnv(mode, process.cwd(), '')
  const publicBase = env.VITE_PUBLIC_PATH?.trim() || '/'

  return {
    plugins: [
      vue(),
      vueJsx(),
      command === 'serve' ? vueDevTools() : null,
      AutoImport({
        imports: ['vue', 'vue-router', '@vueuse/core'], // 开启对应库的 API 自动导入
        resolvers: [
          ElementPlusResolver(),
          IconsResolver({
            prefix: 'Icon',
            enabledCollections: ['ep']
          })
        ],
        dts: fileURLToPath(new URL('./src/auto-imports.d.ts', import.meta.url)),
        eslintrc: {
          enabled: false // 1、改为true用于生成eslint配置。2、生成后改回false，避免重复生成消耗
        }
      }),
      Components({
        resolvers: [
          ElementPlusResolver(),
          IconsResolver({
            prefix: 'Icon',
            enabledCollections: ['ep']
          })
        ],
        dts: fileURLToPath(new URL('./src/components.d.ts', import.meta.url))
      }),
      Icons({
        autoInstall: true
      }),
      // 配置 gzip 压缩，体积大于 10KB 的文件进行压缩
      viteCompression({
        verbose: true,
        disable: false,
        threshold: 10240,
        algorithm: 'gzip',
        ext: '.gz'
      }),
      ElementPlus(),
      visualizer({
        open: false,
        filename: 'stats.html',
        gzipSize: true,
        brotliSize: true
      })
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        // 文件预览未启用 PSD/PSB 支持，避免引入 ag-psd 的 Node.js 专用依赖。
        'ag-psd': fileURLToPath(new URL('./src/utils/unsupported-ag-psd.js', import.meta.url))
      }
    },
    base: publicBase, // 部署基本路径将根据环境变量 `.env` 决定，空字符串回退为根路径
    server: {
      port: 5173, // 端口号
      host: '0.0.0.0', // 监听所有网卡，允许局域网手机访问（需通过 IP）
      open: true, // 启动后是否自动打开浏览器
      cors: true // 允许跨域
      // proxy: {      // 本地开发代理配置，用于解决接口跨域问题
      //   '/api': {
      //     target: 'http://localhost:8080', // 后端接口地址
      //     changeOrigin: true, // 是否改变源地址
      //     rewrite: (path) => path.replace(/^\/api/, '') // 路径重写
      //   }
      // }
    },
    build: {
      outDir: 'dist/devopskit', // 构建产物放在 dist 子目录中，与压缩包分开
      sourcemap: false, // 生产环境是否生成 source map（建议为 false，减少体积、防源码泄露）
      reportCompressedSize: false, // 跳过控制台压缩体积统计，仍由压缩插件生成 .gz 文件
      chunkSizeWarningLimit: 1500, // 触发大文件体积警告的阈值 (单位 kb)
      rolldownOptions: {
        output: {
          // 静态资源分类打包，让所有的文件都有自己的独立目录
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
          // 优化分包策略，将体积较大的库拆分出来
          codeSplitting: {
            groups: [
              {
                name: 'element-plus',
                test: /[\\/]node_modules[\\/](?:element-plus|@element-plus)(?:[\\/]|$)/,
                priority: 20 // 抽离 Element Plus 组件库
              },
              {
                name: 'vue',
                test: /[\\/]node_modules[\\/](?:vue|@vue|vue-router|@vueuse)(?:[\\/]|$)/,
                priority: 20 // 抽离 Vue 核心生态（Vue, Router, VueUse 等）
              },
              {
                name: 'mermaid',
                test: /[\\/]node_modules[\\/](?:mermaid|@mermaid-js)(?:[\\/]|$)/,
                priority: 20 // 抽离 Mermaid 图表库
              },
              {
                name: 'd3',
                test: /[\\/]node_modules[\\/]d3(?:-[^\\/]+)?(?:[\\/]|$)/,
                priority: 20 // 抽离 D3.js 数据可视化库 (通常作为 mermaid 等的依赖)
              },
              {
                name: 'dagre',
                test: /[\\/]node_modules[\\/](?:dagre|dagre-d3-es)(?:[\\/]|$)/,
                priority: 20 // 抽离 Dagre 布局引擎 (通常作为图表库的依赖)
              },
              {
                name: 'china-area-data',
                test: /[\\/]node_modules[\\/]china-area-data(?:[\\/]|$)/,
                priority: 20 // 抽离中国行政区划数据，体积较大
              },
              {
                name: 'fuse',
                test: /[\\/]node_modules[\\/]fuse\.js(?:[\\/]|$)/,
                priority: 20 // 抽离 Fuse.js 模糊搜索库
              },
              {
                name: 'hash-wasm',
                test: /[\\/]node_modules[\\/]hash-wasm(?:[\\/]|$)/,
                priority: 20 // 抽离 hash-wasm 快速哈希计算库 (基于 WebAssembly)
              },
              {
                name: 'vue-diff',
                test: /[\\/]node_modules[\\/]vue-diff(?:[\\/]|$)/,
                priority: 20 // 抽离 Vue-diff 代码差异对比组件库
              },
              {
                name: 'figlet',
                test: /[\\/]node_modules[\\/]figlet(?:[\\/]|$)/,
                priority: 20 // 抽离 Figlet 字符画 (ASCII Art) 生成库
              },
              {
                name: 'file-viewer-deps',
                test: /[\\/]node_modules[\\/](?:@open-file-viewer|pdfjs-dist|@aiden0z|@kenjiuno|@mapbox|docx-preview|dompurify|heic2any|hls\.js|hyparquet|jszip|leaflet|mammoth|marked|pako|postal-mime|seek-bzip|shpjs|three|topojson-client|utif|xlsx|xz-decompress)(?:[\\/]|$)/,
                // 文件预览页本身由路由异步加载；将其专用依赖移出通用 vendor，避免首屏下载。
                // prismjs/components 保持不分包，确保其动态语言包在 window.Prism 初始化后执行。
                priority: 20
              },
              {
                name: 'vendor',
                test: /[\\/]node_modules[\\/](?!prismjs[\\/]components[\\/])/,
                // 文件预览会动态加载 prismjs/components 下的语言包；这些 UMD 模块依赖
                // 已由入口初始化的 window.Prism，合入启动 vendor 会导致执行顺序错误。
                priority: 10
              }
            ]
          }
        }
      }
    }
  }
})
