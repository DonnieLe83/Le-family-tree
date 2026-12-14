import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { brand, brandMark } from '../shared/brand.js'
import { resolveDbPath } from '../server/paths.js'
import { describeKin } from '../shared/kinship.js'
import { layoutTree } from '../shared/layout.js'
import { cardTitle } from '../shared/names.js'
import { buildSeed } from '../shared/seed.js'
import { createApp } from '../server/app.js'
import { openDatabase, readState } from '../server/db.js'

const seed = buildSeed()

function person(id) {
  const found = seed.people.find((item) => item.id === id)
  if (!found) throw new Error(`missing ${id}`)
  return found
}

function title(id, ego = 'cuong') {
  return cardTitle(person(id), describeKin(seed.people, seed.relationships, ego, id), 'vi')
}

function kin(ego, id) {
  return describeKin(seed.people, seed.relationships, ego, id)
}

test('database path follows Railway volume settings', () => {
  const root = '/app'
  assert.equal(resolveDbPath(root, {}), '/app/data/family.db')
  assert.equal(
    resolveDbPath(root, { RAILWAY_VOLUME_MOUNT_PATH: '/data' }),
    '/data/family.db',
  )
  assert.equal(
    resolveDbPath(root, { DB_PATH: '/tmp/custom.db', RAILWAY_VOLUME_MOUNT_PATH: '/data' }),
    '/tmp/custom.db',
  )
})

test('the app name lives in one config', () => {
  assert.equal(brand.name, 'Le Family Tree')
  assert.equal(brand.subtitle, 'Gia Phả Họ Lê')
  assert.equal(brandMark(), 'LF')
})

test('seed covers the ten children and five of Ba', () => {
  assert.equal(seed.people.length, 31)
  assert.equal(seed.people.some((item) => item.id.startsWith('child-')), false)
  const baChildren = seed.relationships
    .filter((rel) => rel.type === 'parent' && rel.a === 'ba')
    .map((rel) => person(rel.b))
    .sort((a, b) => a.birthOrder - b.birthOrder)
  assert.deepEqual(
    baChildren.map((item) => [item.birthOrder, item.givenName, item.gender]),
    [
      [2, 'Tuấn', 'male'],
      [3, 'Tri', 'male'],
      [4, 'Yến', 'female'],
      [5, 'Thuỳ', 'female'],
      [6, 'Cường', 'male'],
    ],
  )
  assert.equal(seed.focusPersonId, 'cuong')
  const children = seed.relationships.filter((rel) => rel.type === 'parent' && rel.a === 'ong-co')
  assert.equal(children.length, 10)
  const orders = children
    .map((rel) => person(rel.b).birthOrder)
    .sort((a, b) => a - b)
  assert.deepEqual(orders, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  assert.equal(baChildren.length, 5)
  assert.equal(seed.relationships.filter((rel) => rel.type === 'spouse').length, 5)
})

test('calling titles from Cuong', () => {
  assert.equal(title('ong-co'), 'Ông Cố')
  assert.equal(title('ong-02'), 'Ông 2 Phấn')
  assert.equal(title('ong-03'), 'Ông 3')
  assert.equal(title('ong-11'), 'Ông 11')
  assert.equal(title('ba'), 'Ba')
  assert.equal(title('chu-7'), 'Chú 7')
  assert.equal(title('chu-kha'), 'Chú Khả')
  assert.equal(title('chu-chinh'), 'Chú Chính')
  assert.equal(title('phu'), 'Thím Phú')
  assert.equal(title('trinh'), 'Thím Trinh')
  assert.equal(title('nguyet'), 'Thím Nguyệt')
  assert.equal(title('tuan'), 'Anh Hai Tuấn')
  assert.equal(title('tri'), 'Anh Ba Tri')
  assert.equal(title('yen'), 'Chị Tư Yến')
  assert.equal(title('thuy'), 'Chị Năm Thuỳ')
  assert.equal(title('ha'), 'Hà')
  assert.equal(title('cuong'), 'Lê Cường')
  assert.equal(title('an'), 'Lê Ân')
  assert.equal(title('thai-an'), 'Lê Thái Ân')
  assert.equal(title('trung'), 'Lê Trung')
  assert.equal(title('khai'), 'Lê Khải')
  assert.equal(title('nguyen'), 'Cao Nguyên')
  assert.equal(title('nghia'), 'Cao Nghĩa')
  assert.equal(kin('cuong', 'trung').vi, 'Cháu trai')
  assert.equal(kin('cuong', 'khai').vi, 'Cháu trai')
  assert.equal(kin('cuong', 'nguyen').vi, 'Cháu trai')
  assert.equal(kin('cuong', 'nghia').vi, 'Cháu trai')
  assert.equal(kin('cuong', 'son').vi, 'Anh rể')
  assert.equal(kin('cuong', 'ha').vi, 'Chị dâu')
  assert.equal(title('cuong', 'tuan'), 'Em Sáu Cường')

  assert.equal(kin('cuong', 'ong-02').vi, 'Ông nội')
  assert.equal(kin('cuong', 'ong-02').en, 'Paternal grandfather')
  assert.equal(kin('cuong', 'ong-03').vi, 'Ông chú')
  assert.equal(kin('cuong', 'ba').en, 'Father')
  assert.equal(kin('cuong', 'chu-7').vi, 'Chú')
  assert.equal(kin('cuong', 'an').en, 'Nephew')
  assert.equal(kin('cuong', 'cuong').vi, 'Tôi')
  assert.equal(kin('tuan', 'ha').vi, 'Vợ')
  assert.equal(kin('an', 'ha').vi, 'Má')
  assert.equal(kin('an', 'ba').vi, 'Ông nội')
  assert.equal(kin('an', 'chu-7').honorificVi, 'ông')
  assert.equal(kin('tuan', 'an').vi, 'Con trai')
})

test('maternal uncle and aunt terms', () => {
  const base = {
    familyName: '',
    givenName: '',
    birthYear: null,
    deathYear: null,
    birthOrder: null,
    ageOrder: null,
    displayOrder: null,
    honorific: null,
    notes: '',
    placeholder: false,
    photo: null,
  }
  const people = [
    { ...base, id: 'child', gender: 'female', givenName: 'Bé' },
    { ...base, id: 'mom', gender: 'female', ageOrder: 20 },
    { ...base, id: 'older-brother', gender: 'male', ageOrder: 10 },
    { ...base, id: 'younger-brother', gender: 'male', ageOrder: 30 },
    { ...base, id: 'younger-sister', gender: 'female', ageOrder: 40 },
    { ...base, id: 'grandma', gender: 'female', givenName: 'Ngoại' },
  ]
  const relationships = [
    { id: '1', type: 'parent', a: 'mom', b: 'child' },
    { id: '2', type: 'parent', a: 'grandma', b: 'mom' },
    { id: '3', type: 'parent', a: 'grandma', b: 'older-brother' },
    { id: '4', type: 'parent', a: 'grandma', b: 'younger-brother' },
    { id: '5', type: 'parent', a: 'grandma', b: 'younger-sister' },
  ]
  assert.equal(describeKin(people, relationships, 'child', 'mom').vi, 'Má')
  assert.equal(describeKin(people, relationships, 'child', 'grandma').vi, 'Bà ngoại')
  assert.equal(describeKin(people, relationships, 'child', 'older-brother').vi, 'Bác')
  assert.equal(describeKin(people, relationships, 'child', 'younger-brother').vi, 'Cậu')
  assert.equal(describeKin(people, relationships, 'child', 'younger-sister').vi, 'Dì')
})

test('layout places couples and the direct line', () => {
  const layout = layoutTree(seed.people, seed.relationships, 'cuong')
  assert.equal(layout.cards.length, seed.people.length)
  assert.equal(new Set(layout.cards.map((card) => card.personId)).size, seed.people.length)
  const card = (id) => layout.cards.find((item) => item.personId === id)
  assert.ok(card('ong-co').y < card('ong-02').y)
  assert.ok(card('ong-02').y < card('ba').y)
  assert.ok(card('ba').y < card('cuong').y)
  assert.ok(card('tuan').y < card('an').y)
  assert.ok(card('ong-02').x < card('ong-03').x)
  assert.ok(card('ong-03').x < card('ong-11').x)
  assert.equal(card('phu').y, card('chu-7').y)
  assert.ok(card('phu').x > card('chu-7').x)
  assert.equal(card('ha').y, card('tuan').y)
  assert.ok(card('ha').x > card('tuan').x)
  assert.equal(card('phu').marriedIn, true)
  assert.equal(card('chu-7').marriedIn, false)
  assert.deepEqual(layout.lineage, ['ong-co', 'ong-02', 'ba', 'cuong'])
  assert.equal(card('ong-co').generation, 1)
  assert.equal(card('an').generation, 5)
  assert.equal(card('cuong').onPath, true)
  assert.equal(card('tuan').onPath, false)
})

test('api persists edits and rejects a cycle', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gia-pha-'))
  const dbPath = path.join(dir, 'family.db')
  const { app, db } = createApp({ dbPath })
  const server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  const port = server.address().port
  const base = `http://127.0.0.1:${port}`

  try {
    const health = await fetch(`${base}/health`)
    assert.equal(health.status, 200)
    assert.equal((await health.json()).ok, true)
    const apiHealth = await fetch(`${base}/api/health`)
    assert.equal(apiHealth.status, 200)

    const stateRes = await fetch(`${base}/api/state`)
    const state = await stateRes.json()
    assert.equal(state.people.length, 31)
    assert.equal(state.focusPersonId, 'cuong')
    assert.equal(
      cardTitle(
        state.people.find((item) => item.id === 'ong-02'),
        describeKin(state.people, state.relationships, 'cuong', 'ong-02'),
        'vi',
      ),
      'Ông 2 Phấn',
    )

    const createdRes = await fetch(`${base}/api/save-person`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        givenName: 'Bình',
        familyName: 'Lê',
        gender: 'male',
        birthYear: 2010,
        placeholder: false,
        notes: 'Thêm để thử',
        parentIds: ['ba'],
        spouseIds: [],
        childIds: [],
      }),
    })
    assert.equal(createdRes.status, 201)
    const created = await createdRes.json()
    const binh = created.people.find((item) => item.id === created.savedId)
    assert.equal(binh.givenName, 'Bình')
    assert.ok(created.relationships.some((rel) => rel.type === 'parent' && rel.a === 'ba' && rel.b === binh.id))

    const editedRes = await fetch(`${base}/api/save-person`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...binh,
        givenName: 'Bình An',
        parentIds: ['ba'],
        spouseIds: [],
        childIds: [],
      }),
    })
    assert.equal(editedRes.status, 201)
    const edited = await editedRes.json()
    assert.equal(edited.people.find((item) => item.id === binh.id).givenName, 'Bình An')
    db.exec('PRAGMA wal_checkpoint(FULL)')
    const reopened = openDatabase(dbPath)
    try {
      const persisted = readState(reopened)
      assert.equal(persisted.people.find((item) => item.id === binh.id).givenName, 'Bình An')
    } finally {
      reopened.close()
    }

    const cycleRes = await fetch(`${base}/api/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'parent', a: 'cuong', b: 'ong-co' }),
    })
    assert.equal(cycleRes.status, 409)
    assert.equal((await cycleRes.json()).error, 'cycle')

    const removedRes = await fetch(`${base}/api/people/${binh.id}`, { method: 'DELETE' })
    assert.equal(removedRes.status, 200)
    const removed = await removedRes.json()
    assert.equal(removed.people.some((item) => item.id === binh.id), false)

    const resetRes = await fetch(`${base}/api/reset`, { method: 'POST' })
    const reset = await resetRes.json()
    assert.equal(reset.people.length, 31)
    assert.equal(reset.focusPersonId, 'cuong')
  } finally {
    await new Promise((resolve) => server.close(resolve))
    db.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test("father's cousins (children of grandfather's siblings) and their families", () => {
  const base = {
    familyName: 'Lê',
    givenName: '',
    birthYear: null,
    deathYear: null,
    birthOrder: null,
    ageOrder: null,
    displayOrder: null,
    honorific: null,
    notes: '',
    placeholder: false,
    photo: null,
  }
  const people = [
    { ...base, id: 'me', gender: 'male', givenName: 'Cường', birthOrder: 6 },
    { ...base, id: 'dad', gender: 'male' },
    { ...base, id: 'grandpa', gender: 'male', givenName: 'Phấn', birthOrder: 2 },
    { ...base, id: 'granduncle', gender: 'male', birthOrder: 6 },
    { ...base, id: 'great', gender: 'male' },
    { ...base, id: 'lien', gender: 'female', givenName: 'Liên', birthOrder: 2 },
    { ...base, id: 'nguyen', gender: 'male', givenName: 'Nguyện', birthOrder: 6 },
    { ...base, id: 'thuy', gender: 'female', givenName: 'Thuý' },
    { ...base, id: 'ti', gender: 'male', givenName: 'Tí' },
    { ...base, id: 'lien-husband', gender: 'male', givenName: 'Chồng' },
    { ...base, id: 'nguyen-wife', gender: 'female', givenName: 'Vợ' },
    { ...base, id: 'lien-son', gender: 'male', givenName: 'Con' },
    { ...base, id: 'ti-daughter', gender: 'female', givenName: 'Gái' },
  ]
  const relationships = [
    { id: '1', type: 'parent', a: 'dad', b: 'me' },
    { id: '2', type: 'parent', a: 'grandpa', b: 'dad' },
    { id: '7', type: 'parent', a: 'great', b: 'grandpa' },
    { id: '8', type: 'parent', a: 'great', b: 'granduncle' },
    ...['lien', 'nguyen', 'thuy', 'ti'].map((id, i) => ({ id: 'c' + i, type: 'parent', a: 'granduncle', b: id })),
    { id: '3', type: 'parent', a: 'lien', b: 'lien-son' },
    { id: '4', type: 'parent', a: 'ti', b: 'ti-daughter' },
    { id: '5', type: 'spouse', a: 'lien', b: 'lien-husband' },
    { id: '6', type: 'spouse', a: 'nguyen', b: 'nguyen-wife' },
  ]
  const t = (id) => cardTitle(people.find((p) => p.id === id), describeKin(people, relationships, 'me', id), 'vi')
  assert.equal(t('granduncle'), 'Ông 6')
  assert.equal(t('lien'), 'Cô 2 Liên')
  assert.equal(t('nguyen'), 'Chú 6 Nguyện')
  assert.equal(t('thuy'), 'Cô Thuý')
  assert.equal(t('ti'), 'Chú Tí')
  assert.equal(describeKin(people, relationships, 'me', 'lien').en, "Aunt (dad's cousin)")
  assert.equal(describeKin(people, relationships, 'me', 'nguyen').en, "Uncle (dad's cousin)")
  assert.equal(describeKin(people, relationships, 'me', 'lien-husband').vi, 'Dượng')
  assert.equal(describeKin(people, relationships, 'me', 'nguyen-wife').vi, 'Thím')
  assert.equal(describeKin(people, relationships, 'me', 'lien-son').vi, 'Anh/chị/em họ')
  assert.equal(describeKin(people, relationships, 'me', 'ti-daughter').vi, 'Anh/chị/em họ')

  // Known older than the father -> Bác
  const older = people.map((p) => (p.id === 'dad' ? { ...p, birthYear: 1960 } : p.id === 'nguyen' ? { ...p, birthYear: 1950 } : p))
  assert.equal(describeKin(older, relationships, 'me', 'nguyen').vi, 'Bác')
})
