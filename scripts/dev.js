import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.API_PORT || '8787', NODE_ENV: 'development' },
})
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const vite = spawn(process.execPath, [viteBin, '--host', '0.0.0.0', '--port', '5173'], {
  cwd: root,
  stdio: 'inherit',
})

function shutdown() {
  server.kill('SIGTERM')
  vite.kill('SIGTERM')
}

process.on('SIGINT', () => {
  shutdown()
  process.exit(0)
})
process.on('SIGTERM', () => {
  shutdown()
  process.exit(0)
})

server.on('exit', (code) => {
  if (code) {
    vite.kill('SIGTERM')
    process.exit(code)
  }
})
vite.on('exit', (code) => {
  server.kill('SIGTERM')
  process.exit(code ?? 0)
})
