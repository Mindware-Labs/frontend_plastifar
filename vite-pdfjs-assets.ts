import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

// Decodificadores (JBIG2, JPEG 2000), perfiles de color y fuentes que pdf.js pide por URL al abrir un PDF.
const FOLDERS = ['wasm', 'cmaps', 'standard_fonts', 'iccs']
const PREFIX = '/pdfjs/'
const TYPES: Record<string, string> = { '.wasm': 'application/wasm', '.js': 'text/javascript' }

export function pdfjsAssets(): Plugin {
  const root = path.resolve(import.meta.dirname, 'node_modules/pdfjs-dist')

  return {
    name: 'plf-pdfjs-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = request.url?.split('?')[0] ?? ''
        if (!url.startsWith(PREFIX)) return next()
        const [folder, name] = url.slice(PREFIX.length).split('/')
        const file = path.join(root, folder, path.basename(name ?? ''))
        if (!FOLDERS.includes(folder) || !existsSync(file) || !statSync(file).isFile()) return next()
        response.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream')
        createReadStream(file).pipe(response)
      })
    },
    generateBundle() {
      for (const folder of FOLDERS) {
        for (const name of readdirSync(path.join(root, folder))) {
          this.emitFile({
            type: 'asset',
            fileName: `pdfjs/${folder}/${name}`,
            source: readFileSync(path.join(root, folder, name)),
          })
        }
      }
    },
  }
}
