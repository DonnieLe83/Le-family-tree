import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { buildSeed } from '../shared/seed.js'
import { HONORIFIC_OPTIONS } from '../shared/names.js'

const HONORIFICS = new Set(HONORIFIC_OPTIONS)

export function openDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  migrate(db)
  seedIfEmpty(db)
  return db
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY,
      given_name TEXT NOT NULL DEFAULT '',
      family_name TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'unknown',
      birth_year INTEGER,
      death_year INTEGER,
      birth_order INTEGER,
      age_order INTEGER,
      display_order INTEGER,
      honorific TEXT,
      notes TEXT NOT NULL DEFAULT '',
      placeholder INTEGER NOT NULL DEFAULT 0,
      photo TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS relationships (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      a TEXT NOT NULL,
      b TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS relationships_a ON relationships(a);
    CREATE INDEX IF NOT EXISTS relationships_b ON relationships(b);
  `)
}

function now() {
  return new Date().toISOString()
}

function mapPerson(row) {
  return {
    id: row.id,
    givenName: row.given_name,
    familyName: row.family_name,
    gender: row.gender,
    birthYear: row.birth_year,
    deathYear: row.death_year,
    birthOrder: row.birth_order,
    ageOrder: row.age_order,
    displayOrder: row.display_order,
    honorific: row.honorific,
    notes: row.notes,
    placeholder: Boolean(row.placeholder),
    photo: row.photo,
  }
}

export function readState(db) {
  const people = db.prepare('SELECT * FROM people ORDER BY created_at, id').all().map(mapPerson)
  const relationships = db
    .prepare('SELECT id, type, a, b FROM relationships ORDER BY id')
    .all()
  const focus = db.prepare(`SELECT value FROM settings WHERE key = 'focusPersonId'`).get()
  return {
    people,
    relationships,
    focusPersonId: focus?.value ?? null,
  }
}

function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    } catch {
      /* already closed */
    }
    throw error
  }
}

function insertPerson(db, person, timestamp) {
  db.prepare(
    `INSERT INTO people (
      id, given_name, family_name, gender, birth_year, death_year, birth_order,
      age_order, display_order, honorific, notes, placeholder, photo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    person.id,
    person.givenName,
    person.familyName,
    person.gender,
    person.birthYear,
    person.deathYear,
    person.birthOrder,
    person.ageOrder,
    person.displayOrder,
    person.honorific,
    person.notes,
    person.placeholder ? 1 : 0,
    person.photo,
    timestamp,
    timestamp,
  )
}

function writeAll(db, state) {
  const timestamp = now()
  db.prepare('DELETE FROM relationships').run()
  db.prepare('DELETE FROM people').run()
  db.prepare('DELETE FROM settings').run()
  for (const person of state.people) insertPerson(db, normalizePerson(person), timestamp)
  const insertRel = db.prepare('INSERT INTO relationships (id, type, a, b) VALUES (?, ?, ?, ?)')
  for (const rel of state.relationships) insertRel.run(rel.id, rel.type, rel.a, rel.b)
  if (state.focusPersonId) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(
      'focusPersonId',
      state.focusPersonId,
    )
  }
}

export function seedIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM people').get()
  if (row.count > 0) return false
  transaction(db, () => writeAll(db, buildSeed()))
  return true
}

export function resetDatabase(db) {
  transaction(db, () => writeAll(db, buildSeed()))
  return readState(db)
}

export function replaceState(db, input) {
  const people = Array.isArray(input?.people) ? input.people : null
  const relationships = Array.isArray(input?.relationships) ? input.relationships : null
  if (!people || !relationships) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  const normalizedPeople = people.map((person, index) => {
    const normalized = normalizePerson({ ...person, id: cleanId(person?.id) || `p-${index + 1}` })
    return normalized
  })
  const ids = new Set(normalizedPeople.map((person) => person.id))
  if (ids.size !== normalizedPeople.length) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  const normalizedRels = relationships.map((rel, index) => {
    const type = rel?.type === 'spouse' ? 'spouse' : rel?.type === 'parent' ? 'parent' : null
    const a = cleanId(rel?.a)
    const b = cleanId(rel?.b)
    if (!type || !a || !b || a === b || !ids.has(a) || !ids.has(b)) {
      const error = new Error('invalid')
      error.code = 'invalid'
      throw error
    }
    return { id: cleanId(rel?.id) || `rel-${index + 1}`, type, a, b }
  })
  let focus = cleanId(input.focusPersonId)
  if (focus && !ids.has(focus)) focus = normalizedPeople[0]?.id || null
  if (!focus) focus = normalizedPeople[0]?.id || null
  transaction(db, () =>
    writeAll(db, { people: normalizedPeople, relationships: normalizedRels, focusPersonId: focus }),
  )
  return readState(db)
}

function cleanId(value) {
  if (typeof value !== 'string') return null
  const id = value.trim()
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return null
  return id
}

function optionalInt(value, min, max, field) {
  if (value == null || value === '') return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    const error = new Error(field)
    error.code = 'invalid'
    throw error
  }
  return value
}

function normalizePerson(input, { requireId = true } = {}) {
  const id = cleanId(input?.id)
  if (requireId && !id) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  const gender = input?.gender
  if (gender != null && !['male', 'female', 'unknown'].includes(gender)) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  let honorific = input?.honorific ?? null
  if (honorific === '') honorific = null
  if (honorific != null && !HONORIFICS.has(honorific)) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  const givenName = clipText(input?.givenName, 80)
  const familyName = clipText(input?.familyName, 80)
  const notes = clipText(input?.notes, 4000)
  let photo = input?.photo ?? null
  if (photo === '') photo = null
  if (photo != null) {
    if (typeof photo !== 'string' || !photo.startsWith('data:image/') || photo.length > 400_000) {
      const error = new Error('photo')
      error.code = 'invalid'
      throw error
    }
  }
  return {
    id,
    givenName,
    familyName,
    gender: gender || 'unknown',
    birthYear: optionalInt(input?.birthYear ?? null, 1500, 2200, 'birthYear'),
    deathYear: optionalInt(input?.deathYear ?? null, 1500, 2200, 'deathYear'),
    birthOrder: optionalInt(input?.birthOrder ?? null, 1, 40, 'birthOrder'),
    ageOrder: optionalInt(input?.ageOrder ?? null, 1, 999, 'ageOrder'),
    displayOrder: optionalInt(input?.displayOrder ?? null, 1, 999, 'displayOrder'),
    honorific,
    notes,
    placeholder: Boolean(input?.placeholder),
    photo,
  }
}

function clipText(value, max) {
  if (value == null) return ''
  if (typeof value !== 'string') {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  return value.trim().slice(0, max)
}

function personExists(db, id) {
  return Boolean(db.prepare('SELECT 1 FROM people WHERE id = ?').get(id))
}

function wouldCycle(db, parentId, childId) {
  if (parentId === childId) return true
  const next = db.prepare(`SELECT b FROM relationships WHERE type = 'parent' AND a = ?`)
  const stack = [childId]
  const seen = new Set()
  while (stack.length) {
    const current = stack.pop()
    if (current === parentId) return true
    if (seen.has(current)) continue
    seen.add(current)
    for (const row of next.all(current)) stack.push(row.b)
  }
  return false
}

export function createPerson(db, input) {
  const id = cleanId(input?.id) || crypto.randomUUID()
  const person = normalizePerson({ ...input, id })
  if (personExists(db, person.id)) {
    const error = new Error('duplicate')
    error.code = 'duplicate'
    throw error
  }
  const timestamp = now()
  insertPerson(db, person, timestamp)
  return mapPerson(db.prepare('SELECT * FROM people WHERE id = ?').get(person.id))
}

export function updatePerson(db, id, input) {
  const clean = cleanId(id)
  if (!clean || !personExists(db, clean)) {
    const error = new Error('not_found')
    error.code = 'not_found'
    throw error
  }
  const person = normalizePerson({ ...input, id: clean })
  db.prepare(
    `UPDATE people SET
      given_name = ?, family_name = ?, gender = ?, birth_year = ?, death_year = ?,
      birth_order = ?, age_order = ?, display_order = ?, honorific = ?, notes = ?,
      placeholder = ?, photo = ?, updated_at = ?
    WHERE id = ?`,
  ).run(
    person.givenName,
    person.familyName,
    person.gender,
    person.birthYear,
    person.deathYear,
    person.birthOrder,
    person.ageOrder,
    person.displayOrder,
    person.honorific,
    person.notes,
    person.placeholder ? 1 : 0,
    person.photo,
    now(),
    clean,
  )
  return mapPerson(db.prepare('SELECT * FROM people WHERE id = ?').get(clean))
}

export function deletePerson(db, id) {
  const clean = cleanId(id)
  if (!clean || !personExists(db, clean)) {
    const error = new Error('not_found')
    error.code = 'not_found'
    throw error
  }
  transaction(db, () => {
    db.prepare('DELETE FROM relationships WHERE a = ? OR b = ?').run(clean, clean)
    db.prepare('DELETE FROM people WHERE id = ?').run(clean)
    const focus = db.prepare(`SELECT value FROM settings WHERE key = 'focusPersonId'`).get()
    if (focus?.value === clean) {
      const next = db.prepare('SELECT id FROM people ORDER BY created_at, id LIMIT 1').get()
      if (next) {
        db.prepare(`UPDATE settings SET value = ? WHERE key = 'focusPersonId'`).run(next.id)
      } else {
        db.prepare(`DELETE FROM settings WHERE key = 'focusPersonId'`).run()
      }
    }
  })
  return readState(db)
}

export function createRelationship(db, input) {
  const type = input?.type === 'spouse' ? 'spouse' : input?.type === 'parent' ? 'parent' : null
  const a = cleanId(input?.a)
  const b = cleanId(input?.b)
  if (!type || !a || !b || a === b || !personExists(db, a) || !personExists(db, b)) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  if (type === 'parent' && wouldCycle(db, a, b)) {
    const error = new Error('cycle')
    error.code = 'cycle'
    throw error
  }
  const existing =
    type === 'parent'
      ? db.prepare(`SELECT id FROM relationships WHERE type = 'parent' AND a = ? AND b = ?`).get(a, b)
      : db
          .prepare(
            `SELECT id FROM relationships WHERE type = 'spouse' AND ((a = ? AND b = ?) OR (a = ? AND b = ?))`,
          )
          .get(a, b, b, a)
  if (existing) {
    const error = new Error('duplicate')
    error.code = 'duplicate'
    throw error
  }
  const id = crypto.randomUUID()
  db.prepare('INSERT INTO relationships (id, type, a, b) VALUES (?, ?, ?, ?)').run(id, type, a, b)
  return { id, type, a, b }
}

export function deleteRelationship(db, id) {
  const clean = cleanId(id)
  if (!clean) {
    const error = new Error('not_found')
    error.code = 'not_found'
    throw error
  }
  const result = db.prepare('DELETE FROM relationships WHERE id = ?').run(clean)
  if (!result.changes) {
    const error = new Error('not_found')
    error.code = 'not_found'
    throw error
  }
  return { ok: true }
}

function idList(value) {
  if (value == null) return []
  if (!Array.isArray(value)) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  const ids = []
  for (const item of value) {
    const id = cleanId(item)
    if (!id) {
      const error = new Error('invalid')
      error.code = 'invalid'
      throw error
    }
    if (!ids.includes(id)) ids.push(id)
  }
  return ids
}

export function savePersonGraph(db, input) {
  const parentIds = idList(input?.parentIds)
  const spouseIds = idList(input?.spouseIds)
  const childIds = idList(input?.childIds)
  let savedId = null
  transaction(db, () => {
    const requestedId = cleanId(input?.id)
    const person =
      requestedId && personExists(db, requestedId)
        ? updatePerson(db, requestedId, input)
        : createPerson(db, { ...input, id: requestedId || undefined })
    savedId = person.id
    if (
      parentIds.includes(savedId) ||
      spouseIds.includes(savedId) ||
      childIds.includes(savedId) ||
      parentIds.some((id) => spouseIds.includes(id) || childIds.includes(id)) ||
      spouseIds.some((id) => childIds.includes(id))
    ) {
      const error = new Error('invalid')
      error.code = 'invalid'
      throw error
    }
    const rels = db.prepare('SELECT id, type, a, b FROM relationships').all()
    const drop = (rows) => {
      for (const rel of rows) deleteRelationship(db, rel.id)
    }
    const parentRels = rels.filter((rel) => rel.type === 'parent' && rel.b === savedId)
    const childRels = rels.filter((rel) => rel.type === 'parent' && rel.a === savedId)
    const spouseRels = rels.filter(
      (rel) => rel.type === 'spouse' && (rel.a === savedId || rel.b === savedId),
    )
    drop(parentRels.filter((rel) => !parentIds.includes(rel.a)))
    drop(childRels.filter((rel) => !childIds.includes(rel.b)))
    drop(
      spouseRels.filter((rel) => {
        const other = rel.a === savedId ? rel.b : rel.a
        return !spouseIds.includes(other)
      }),
    )
    for (const parentId of parentIds) {
      if (!parentRels.some((rel) => rel.a === parentId)) {
        createRelationship(db, { type: 'parent', a: parentId, b: savedId })
      }
    }
    for (const childId of childIds) {
      if (!childRels.some((rel) => rel.b === childId)) {
        createRelationship(db, { type: 'parent', a: savedId, b: childId })
      }
    }
    for (const spouseId of spouseIds) {
      if (!spouseRels.some((rel) => rel.a === spouseId || rel.b === spouseId)) {
        createRelationship(db, { type: 'spouse', a: savedId, b: spouseId })
      }
    }
  })
  return { ...readState(db), savedId }
}

export function setFocus(db, personId) {
  const clean = cleanId(personId)
  if (!clean || !personExists(db, clean)) {
    const error = new Error('invalid')
    error.code = 'invalid'
    throw error
  }
  db.prepare(
    `INSERT INTO settings (key, value) VALUES ('focusPersonId', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(clean)
  return { focusPersonId: clean }
}
