import { readFile } from 'node:fs/promises'
import { defineConfig, loadEnv } from 'vite'
import { createLessonHelp } from './server/lesson-help.mjs'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const catalog = new URL('./personal/word-list.local.json', import.meta.url)
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const loopbackHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i
function personalPreview() {
  return {
    name: 'personal-vocabulary-preview',
    configurePreviewServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.method !== 'GET' || request.url !== '/__personal-vocabulary.json') return next()
        if (!loopbackAddresses.has(request.socket.remoteAddress) || !loopbackHost.test(request.headers.host ?? '')) {
          response.statusCode = 404
          response.end()
          return
        }
        try {
          const data = await readFile(catalog)
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-store')
          response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
          response.end(data)
        } catch (error) {
          response.statusCode = error.code === 'ENOENT' ? 404 : 500
          response.end()
        }
      })
    },
  }
}
function lessonHelpPreview(env) {
  const assist = createLessonHelp({env,local:true})
  const configure = server => {
    server.middlewares.use((request,response,next) => {
      if (request.url !== '/api/lesson-help') return next()
      void assist(request,response)
    })
  }
  return {name:'lesson-help',configureServer:configure,configurePreviewServer:configure}
}
export default defineConfig(({mode})=>({
  plugins:[react(),tailwind(),personalPreview(),lessonHelpPreview({...loadEnv(mode,process.cwd(),''),...process.env})],
  build:{target:'safari16'},
}))
