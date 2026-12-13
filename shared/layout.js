/** Top-down family layout. Blood relatives form the tree; spouses sit beside them. */

export const CARD_W = 176
export const CARD_H = 108
const SPOUSE_GAP = 18
const SIB_GAP = 32
const GEN_GAP = 76
const PAD = 36
const ROOT_GAP = 80

function comparePeople(byId, a, b) {
  const pa = byId.get(a)
  const pb = byId.get(b)
  if (!pa || !pb) return String(a).localeCompare(String(b))
  if (pa.displayOrder != null && pb.displayOrder != null && pa.displayOrder !== pb.displayOrder) {
    return pa.displayOrder - pb.displayOrder
  }
  if (pa.displayOrder != null && pb.displayOrder == null) return -1
  if (pb.displayOrder != null && pa.displayOrder == null) return 1
  if (pa.birthOrder != null && pb.birthOrder != null && pa.birthOrder !== pb.birthOrder) {
    return pa.birthOrder - pb.birthOrder
  }
  const nameA = `${pa.familyName || ''} ${pa.givenName || ''}`.trim()
  const nameB = `${pb.familyName || ''} ${pb.givenName || ''}`.trim()
  return nameA.localeCompare(nameB, 'vi')
}

export function layoutTree(people, relationships, focusId) {
  const byId = new Map(people.map((person) => [person.id, person]))
  const parents = new Map()
  const children = new Map()
  const spouses = new Map()

  const add = (map, key, value) => {
    if (!map.has(key)) map.set(key, [])
    const list = map.get(key)
    if (!list.includes(value)) list.push(value)
  }

  for (const rel of relationships) {
    if (!byId.has(rel.a) || !byId.has(rel.b)) continue
    if (rel.type === 'parent') {
      add(parents, rel.b, rel.a)
      add(children, rel.a, rel.b)
    } else if (rel.type === 'spouse') {
      add(spouses, rel.a, rel.b)
      add(spouses, rel.b, rel.a)
    }
  }

  function anchorParent(childId) {
    const pars = parents.get(childId) || []
    if (!pars.length) return null
    if (pars.length === 1) return pars[0]
    const withAncestors = pars.filter((id) => (parents.get(id) || []).length > 0)
    const pool = withAncestors.length ? withAncestors : pars
    return pool.find((id) => byId.get(id)?.gender === 'male') || pool[0]
  }

  function isSideSpouse(id) {
    if ((parents.get(id) || []).length) return false
    const partners = spouses.get(id) || []
    if (!partners.length) return false
    const kids = children.get(id) || []
    if (kids.some((childId) => anchorParent(childId) === id)) return false
    const partnerIsStructural = partners.some((partnerId) => {
      if ((parents.get(partnerId) || []).length) return true
      const partnerKids = children.get(partnerId) || []
      return partnerKids.some((childId) => anchorParent(childId) === partnerId)
    })
    if (partnerIsStructural) return true
    return partners.some((partnerId) => couplePrimary(id, partnerId) === partnerId)
  }

  function couplePrimary(a, b) {
    const pa = byId.get(a)
    const pb = byId.get(b)
    if (pa?.gender === 'male' && pb?.gender !== 'male') return a
    if (pb?.gender === 'male' && pa?.gender !== 'male') return b
    return a < b ? a : b
  }

  function hostAnchor(spouseId) {
    const partners = spouses.get(spouseId) || []
    return partners.find((id) => !isSideSpouse(id)) || partners[0] || null
  }

  function sideSpouses(id) {
    return (spouses.get(id) || [])
      .filter((spouseId) => isSideSpouse(spouseId) && hostAnchor(spouseId) === id)
      .sort((a, b) => comparePeople(byId, a, b))
  }

  function childNodes(id) {
    return (children.get(id) || [])
      .filter((childId) => anchorParent(childId) === id && !isSideSpouse(childId))
      .sort((a, b) => comparePeople(byId, a, b))
  }

  function coupleWidth(id) {
    const count = 1 + sideSpouses(id).length
    return count * CARD_W + (count - 1) * SPOUSE_GAP
  }

  const widthMemo = new Map()
  function measure(id, stack = new Set()) {
    if (widthMemo.has(id)) return widthMemo.get(id)
    if (stack.has(id)) return CARD_W
    stack.add(id)
    const kids = childNodes(id).filter((childId) => !stack.has(childId))
    let kidsWidth = 0
    if (kids.length) {
      kidsWidth =
        kids.reduce((sum, childId) => sum + measure(childId, stack), 0) +
        SIB_GAP * (kids.length - 1)
    }
    stack.delete(id)
    const width = Math.max(coupleWidth(id), kidsWidth)
    widthMemo.set(id, width)
    return width
  }

  function lineageOf(id) {
    if (!id || !byId.has(id)) return []
    const side = isSideSpouse(id)
    let current = side ? hostAnchor(id) : id
    const chain = []
    const guard = new Set()
    while (current && byId.has(current) && !guard.has(current)) {
      guard.add(current)
      chain.push(current)
      current = anchorParent(current)
    }
    chain.reverse()
    if (side && id !== chain[chain.length - 1]) chain.push(id)
    return chain
  }

  const lineage = lineageOf(focusId)
  const path = new Set(lineage)
  const cards = []
  const lines = []
  const pos = new Map()
  const placed = new Set()

  function place(id, left, depth, stack) {
    if (stack.has(id) || placed.has(id)) return
    placed.add(id)
    stack.add(id)
    const kids = childNodes(id).filter((childId) => !stack.has(childId))
    const myWidth = measure(id)
    const rowWidth = coupleWidth(id)
    const coupleLeft = left + (myWidth - rowWidth) / 2
    const y = PAD + depth * (CARD_H + GEN_GAP)
    const centerX = coupleLeft + rowWidth / 2
    pos.set(id, { centerX, y })

    cards.push({
      personId: id,
      x: coupleLeft,
      y,
      generation: depth + 1,
      onPath: path.has(id),
      marriedIn: false,
      anchorId: id,
    })

    const partners = sideSpouses(id)
    partners.forEach((spouseId, index) => {
      const x = coupleLeft + (index + 1) * (CARD_W + SPOUSE_GAP)
      cards.push({
        personId: spouseId,
        x,
        y,
        generation: depth + 1,
        onPath: path.has(spouseId),
        marriedIn: true,
        anchorId: id,
      })
      placed.add(spouseId)
      const previousRight = coupleLeft + index * (CARD_W + SPOUSE_GAP) + CARD_W
      lines.push({
        kind: 'spouse',
        onPath: false,
        x1: previousRight,
        y1: y + CARD_H / 2,
        x2: x,
        y2: y + CARD_H / 2,
      })
    })

    let kidsWidth = 0
    const kidWidths = kids.map((childId) => measure(childId))
    if (kids.length) {
      kidsWidth = kidWidths.reduce((sum, width) => sum + width, 0) + SIB_GAP * (kids.length - 1)
    }
    let childLeft = left + (myWidth - kidsWidth) / 2
    for (let index = 0; index < kids.length; index += 1) {
      place(kids[index], childLeft, depth + 1, stack)
      childLeft += kidWidths[index] + SIB_GAP
    }

    const childCenters = kids
      .map((childId) => pos.get(childId))
      .filter((entry) => entry)
    if (childCenters.length) {
      const busY = y + CARD_H + GEN_GAP / 2
      const xs = childCenters.map((entry) => entry.centerX)
      const minX = Math.min(centerX, ...xs)
      const maxX = Math.max(centerX, ...xs)
      lines.push({ kind: 'blood', onPath: false, x1: centerX, y1: y + CARD_H, x2: centerX, y2: busY })
      lines.push({ kind: 'blood', onPath: false, x1: minX, y1: busY, x2: maxX, y2: busY })
      for (const entry of childCenters) {
        lines.push({
          kind: 'blood',
          onPath: false,
          x1: entry.centerX,
          y1: busY,
          x2: entry.centerX,
          y2: entry.y,
        })
      }
      for (const childId of kids) {
        if (!path.has(id) || !path.has(childId)) continue
        const entry = pos.get(childId)
        if (!entry) continue
        lines.push({ kind: 'blood', onPath: true, x1: centerX, y1: y + CARD_H, x2: centerX, y2: busY })
        lines.push({ kind: 'blood', onPath: true, x1: centerX, y1: busY, x2: entry.centerX, y2: busY })
        lines.push({
          kind: 'blood',
          onPath: true,
          x1: entry.centerX,
          y1: busY,
          x2: entry.centerX,
          y2: entry.y,
        })
      }
    }

    stack.delete(id)
  }

  const nodes = people.map((person) => person.id).filter((id) => !isSideSpouse(id))
  const roots = nodes.filter((id) => !anchorParent(id)).sort((a, b) => comparePeople(byId, a, b))
  let cursor = PAD
  for (const rootId of roots) {
    place(rootId, cursor, 0, new Set())
    cursor += measure(rootId) + ROOT_GAP
  }
  for (const id of nodes) {
    if (placed.has(id)) continue
    place(id, cursor, 0, new Set())
    cursor += measure(id) + ROOT_GAP
  }

  let maxX = PAD
  let maxY = PAD
  for (const card of cards) {
    maxX = Math.max(maxX, card.x + CARD_W)
    maxY = Math.max(maxY, card.y + CARD_H)
  }

  lines.sort((a, b) => Number(a.onPath) - Number(b.onPath))

  return {
    width: Math.max(maxX + PAD, PAD * 2),
    height: Math.max(maxY + PAD, PAD * 2),
    lineage,
    cards,
    lines,
  }
}
