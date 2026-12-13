import express from 'express'
import path from 'node:path'
import {
  createPerson,
  createRelationship,
  deletePerson,
  deleteRelationship,
  openDatabase,
  readState,
  replaceState,
  resetDatabase,
  savePersonGraph,
  setFocus,
  updatePerson,
} from './db.js'

function sendError(res, error) {
  const code = error?.code || 'server'
  const status = code === 'not_found' ? 404 : code === 'cycle' || code === 'duplicate' ? 409 : code === 'invalid' ? 400 : 500
  if (status === 500) console.error(error)
  res.status(status).json({ error: status === 500 ? 'server' : code })
}

export function createApp({ dbPath, staticDir = null }) {
  const db = openDatabase(dbPath)
  const app = express()
  app.use(express.json({ limit: '3mb' }))

  const health = (_req, res) => {
    res.json({ ok: true })
  }
  app.get('/health', health)
  app.get('/api/health', health)

  app.get('/api/state', (_req, res) => {
    res.json(readState(db))
  })

  app.get('/api/export', (_req, res) => {
    res.json({ ...readState(db), exportedAt: new Date().toISOString() })
  })

  app.post('/api/import', (req, res) => {
    try {
      res.json(replaceState(db, req.body))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.post('/api/reset', (_req, res) => {
    try {
      res.json(resetDatabase(db))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.post('/api/save-person', (req, res) => {
    try {
      res.status(201).json(savePersonGraph(db, req.body))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.post('/api/people', (req, res) => {
    try {
      res.status(201).json(createPerson(db, req.body))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.put('/api/people/:id', (req, res) => {
    try {
      res.json(updatePerson(db, req.params.id, req.body))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.delete('/api/people/:id', (req, res) => {
    try {
      res.json(deletePerson(db, req.params.id))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.post('/api/relationships', (req, res) => {
    try {
      res.status(201).json(createRelationship(db, req.body))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.delete('/api/relationships/:id', (req, res) => {
    try {
      res.json(deleteRelationship(db, req.params.id))
    } catch (error) {
      sendError(res, error)
    }
  })

  app.put('/api/settings', (req, res) => {
    try {
      res.json(setFocus(db, req.body?.focusPersonId))
    } catch (error) {
      sendError(res, error)
    }
  })

  if (staticDir) {
    app.use(express.static(staticDir))
    app.use((req, res, next) => {
      if (req.path.startsWith('/api')) return res.status(404).json({ error: 'not_found' })
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      res.sendFile(path.join(staticDir, 'index.html'))
    })
  }

  return { app, db }
}
