import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)

function threeLiveSandboxAssetsPlugin(): Plugin {
  const entryPath = require.resolve('three-live')
  const entryDir = path.dirname(entryPath)
  const distDir = fs.existsSync(path.join(entryDir, 'three-live.min.js'))
    ? entryDir
    : path.join(entryDir, 'dist')
  const sandboxAssetSpecs: ReadonlyArray<{ fileName: string; contentType: string }> = [
    { fileName: 'three-live.min.js', contentType: 'application/javascript; charset=utf-8' },
    { fileName: 'three-live-studio.min.js', contentType: 'application/javascript; charset=utf-8' },
    { fileName: 'three-live-sandbox.html', contentType: 'text/html; charset=utf-8' },
    {
      fileName: 'three-live-kit-electronics.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
    {
      fileName: 'three-live-kit-mechanical.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
    {
      fileName: 'three-live-kit-industrial.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
    {
      fileName: 'three-live-kit-architecture.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
    {
      fileName: 'three-live-kit-science.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
    { fileName: 'three-live-cad.min.js', contentType: 'application/javascript; charset=utf-8' },
    {
      fileName: 'three-live-procedural.min.js',
      contentType: 'application/javascript; charset=utf-8',
    },
  ]
  const assets = new Map<string, { filePath: string; contentType: string }>(
    sandboxAssetSpecs.map(({ fileName, contentType }) => [
      `/three-live-assets/${fileName}`,
      {
        filePath: path.join(distDir, fileName),
        contentType,
      },
    ]),
  )

  return {
    name: 'three-live-sandbox-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const method = req.method?.toUpperCase()
        if (method !== 'GET' && method !== 'HEAD') {
          next()
          return
        }
        const pathname = req.url?.split('?')[0] ?? ''
        const asset = assets.get(pathname)
        if (!asset) {
          next()
          return
        }
        try {
          const content = fs.readFileSync(asset.filePath)
          res.statusCode = 200
          res.setHeader('Content-Type', asset.contentType)
          res.setHeader('X-Content-Type-Options', 'nosniff')
          res.setHeader('Cache-Control', 'no-cache')
          if (method === 'HEAD') {
            res.end()
            return
          }
          res.end(content)
        } catch (error) {
          next(error)
        }
      })
    },
    writeBundle(options) {
      const outDir = options.dir
        ? path.resolve(options.dir)
        : path.resolve(__dirname, 'dist')
      const targetDir = path.join(outDir, 'three-live-assets')
      fs.mkdirSync(targetDir, { recursive: true })
      for (const { fileName } of sandboxAssetSpecs) {
        fs.copyFileSync(
          path.join(distDir, fileName),
          path.join(targetDir, fileName),
        )
      }
    },
  }
}

export default defineConfig({
  base: '/',
  envDir: path.resolve(__dirname, '../..'),
  plugins: [react(), threeLiveSandboxAssetsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ppt-api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ppt-api/, ''),
      },
      '/video-api': {
        target: 'http://127.0.0.1:4020',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/video-api/, ''),
      },
    },
  },
})
