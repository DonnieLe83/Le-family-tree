import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { brand } from '../shared/brand.js'
import { createApp } from './app.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dbPath = process.env.DB_PATH || path.join(root, 'data', 'family.db')
const staticDir = process.env.NODE_ENV === 'production' ? path.join(root, 'dist') : null
const { app } = createApp({ dbPath, staticDir })
const port = Number(process.env.PORT || 8787)

app.listen(port, '0.0.0.0', () => {
  console.log(`${brand.name} listening on http://localhost:${port}`)
})
