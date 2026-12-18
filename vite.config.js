import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'algovision-license',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'licenses/AlgoVision-MIT.txt',
        source: readFileSync(new URL('./LICENSE', import.meta.url)),
      })
    },
  }],
})
