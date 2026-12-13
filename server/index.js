import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { brand } from '../shared/brand.js'
import { createApp } from './app.js'
import { resolveDbPath } from './paths.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dbPath = resolveDbPath(root)
const staticDir = process.env.NODE_ENV === 'production' ? path.join(root, 'dist') : null
if (staticDir && !fs.existsSync(path.join(staticDir, 'index.html'))) {
  console.warn(`${brand.name}: ${staticDir} is missing. Run npm run build before npm start.`)
}
const { app } = createApp({ dbPath, staticDir })
const port = Number(process.env.PORT || 8787)

app.listen(port, '0.0.0.0', () => {
  console.log(`${brand.name} listening on 0.0.0.0:${port}`)
  console.log(`${brand.name} database ${dbPath}`)
})
