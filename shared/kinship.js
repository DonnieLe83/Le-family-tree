/**
 * Kinship from a chosen "me" person.
 * Terms follow everyday southern Vietnamese usage (ba, má, chú, cô, cậu, dì, thím).
 * Age uses birth order (lower số thứ is older), then birth year, then ageOrder.
 * ageOrder is a private older/younger rank for people whose số thứ is unknown.
 */

const GLOSS = {
  ông: { vi: 'Ông', en: 'Grandfather or great-uncle' },
  bà: { vi: 'Bà', en: 'Grandmother or great-aunt' },
  bác: { vi: 'Bác', en: "Parent's older sibling" },
  chú: { vi: 'Chú', en: "Father's younger brother" },
  cô: { vi: 'Cô', en: "Father's younger sister" },
  cậu: { vi: 'Cậu', en: "Mother's brother" },
  dì: { vi: 'Dì', en: "Mother's sister" },
  ba: { vi: 'Ba', en: 'Father' },
  má: { vi: 'Má', en: 'Mother' },
  anh: { vi: 'Anh', en: 'Older brother' },
  chị: { vi: 'Chị', en: 'Older sister' },
  em: { vi: 'Em', en: 'Younger sibling' },
  thím: { vi: 'Thím', en: "Father's younger brother's wife" },
  mợ: { vi: 'Mợ', en: "Mother's brother's wife" },
  dượng: { vi: 'Dượng', en: "Aunt's husband" },
}

function kin(partial) {
  return {
    key: 'relative',
    honorificVi: null,
    vi: 'Họ',
    en: 'Relative',
    ...partial,
  }
}

function build(people, relationships) {
  const byId = new Map(people.map((person) => [person.id, person]))
  const parents = new Map()
  const spouses = new Map()

  const add = (map, key, value) => {
    if (!map.has(key)) map.set(key, [])
    const list = map.get(key)
    if (!list.includes(value)) list.push(value)
  }

  for (const rel of relationships) {
    if (rel.type === 'parent') {
      add(parents, rel.b, rel.a)
    } else if (rel.type === 'spouse') {
      add(spouses, rel.a, rel.b)
      add(spouses, rel.b, rel.a)
    }
  }

  return { byId, parents, spouses }
}

function parentsOf(ctx, id) {
  return ctx.parents.get(id) || []
}

function spousesOf(ctx, id) {
  return ctx.spouses.get(id) || []
}

function genderOf(ctx, id) {
  return ctx.byId.get(id)?.gender || 'unknown'
}

function ageRelation(ctx, a, b) {
  const pa = ctx.byId.get(a)
  const pb = ctx.byId.get(b)
  if (!pa || !pb) return 'unknown'
  if (pa.birthOrder != null && pb.birthOrder != null && pa.birthOrder !== pb.birthOrder) {
    return pa.birthOrder < pb.birthOrder ? 'a-older' : 'b-older'
  }
  if (pa.birthYear != null && pb.birthYear != null && pa.birthYear !== pb.birthYear) {
    return pa.birthYear < pb.birthYear ? 'a-older' : 'b-older'
  }
  if (pa.ageOrder != null && pb.ageOrder != null && pa.ageOrder !== pb.ageOrder) {
    return pa.ageOrder < pb.ageOrder ? 'a-older' : 'b-older'
  }
  return 'unknown'
}

function olderFlag(ctx, personId, relativeToId) {
  const age = ageRelation(ctx, personId, relativeToId)
  if (age === 'a-older') return 'older'
  if (age === 'b-older') return 'younger'
  return 'unknown'
}

function isSibling(ctx, a, b) {
  if (!a || !b || a === b) return false
  const otherParents = new Set(parentsOf(ctx, b))
  return parentsOf(ctx, a).some((parentId) => otherParents.has(parentId))
}

function ancestorsOf(ctx, id) {
  const map = new Map()
  const queue = parentsOf(ctx, id).map((parentId) => ({
    id: parentId,
    dist: 1,
    through: parentId,
  }))
  while (queue.length) {
    const current = queue.shift()
    const previous = map.get(current.id)
    if (previous && previous.dist <= current.dist) continue
    map.set(current.id, { dist: current.dist, through: current.through })
    for (const parentId of parentsOf(ctx, current.id)) {
      queue.push({ id: parentId, dist: current.dist + 1, through: current.through })
    }
  }
  return map
}

function sideOf(ctx, throughParentId) {
  const gender = genderOf(ctx, throughParentId)
  if (gender === 'male') return 'paternal'
  if (gender === 'female') return 'maternal'
  return 'unknown'
}

function parentTerm(gender) {
  if (gender === 'male') return kin({ key: 'father', honorificVi: 'ba', vi: 'Ba', en: 'Father' })
  if (gender === 'female') return kin({ key: 'mother', honorificVi: 'má', vi: 'Má', en: 'Mother' })
  return kin({ key: 'parent', vi: 'Cha hoặc mẹ', en: 'Parent' })
}

function childTerm(gender) {
  if (gender === 'male') return kin({ key: 'son', vi: 'Con trai', en: 'Son' })
  if (gender === 'female') return kin({ key: 'daughter', vi: 'Con gái', en: 'Daughter' })
  return kin({ key: 'child', vi: 'Con', en: 'Child' })
}

function grandTerm(gender, side) {
  if (side === 'paternal' && gender === 'male') {
    return kin({ key: 'paternal-grandfather', honorificVi: 'ông', vi: 'Ông nội', en: 'Paternal grandfather' })
  }
  if (side === 'paternal' && gender === 'female') {
    return kin({ key: 'paternal-grandmother', honorificVi: 'bà', vi: 'Bà nội', en: 'Paternal grandmother' })
  }
  if (side === 'maternal' && gender === 'male') {
    return kin({ key: 'maternal-grandfather', honorificVi: 'ông', vi: 'Ông ngoại', en: 'Maternal grandfather' })
  }
  if (side === 'maternal' && gender === 'female') {
    return kin({ key: 'maternal-grandmother', honorificVi: 'bà', vi: 'Bà ngoại', en: 'Maternal grandmother' })
  }
  if (gender === 'male') return kin({ key: 'grandfather', honorificVi: 'ông', vi: 'Ông', en: 'Grandfather' })
  if (gender === 'female') return kin({ key: 'grandmother', honorificVi: 'bà', vi: 'Bà', en: 'Grandmother' })
  return kin({ key: 'grandparent', vi: 'Ông bà', en: 'Grandparent' })
}

function greatTerm(gender, side) {
  const maternal = side === 'maternal'
  if (gender === 'female') {
    return kin({
      key: 'great-grandmother',
      honorificVi: 'bà',
      vi: 'Bà cố',
      en: maternal ? 'Maternal great-grandmother' : 'Great-grandmother',
    })
  }
  if (gender === 'male') {
    return kin({
      key: 'great-grandfather',
      honorificVi: 'ông',
      vi: 'Ông Cố',
      en: maternal ? 'Maternal great-grandfather' : 'Great-grandfather',
    })
  }
  return kin({ key: 'great-grandparent', vi: 'Ông bà cố', en: 'Great-grandparent' })
}

function spouseTerm(gender) {
  if (gender === 'female') return kin({ key: 'wife', vi: 'Vợ', en: 'Wife' })
  if (gender === 'male') return kin({ key: 'husband', vi: 'Chồng', en: 'Husband' })
  return kin({ key: 'spouse', vi: 'Vợ hoặc chồng', en: 'Spouse' })
}

function siblingTerm(ctx, egoId, otherId) {
  const gender = genderOf(ctx, otherId)
  const age = olderFlag(ctx, otherId, egoId)
  if (age === 'older' && gender === 'male') {
    return kin({ key: 'brother', honorificVi: 'anh', vi: 'Anh', en: 'Older brother', age, siblingGender: 'male' })
  }
  if (age === 'older' && gender === 'female') {
    return kin({ key: 'sister', honorificVi: 'chị', vi: 'Chị', en: 'Older sister', age, siblingGender: 'female' })
  }
  if (age === 'younger' && gender === 'female') {
    return kin({ key: 'sister', honorificVi: 'em', vi: 'Em gái', en: 'Younger sister', age, siblingGender: 'female' })
  }
  if (age === 'younger' && gender === 'male') {
    return kin({ key: 'brother', honorificVi: 'em', vi: 'Em trai', en: 'Younger brother', age, siblingGender: 'male' })
  }
  if (age === 'younger') {
    return kin({ key: 'sibling', honorificVi: 'em', vi: 'Em', en: 'Younger sibling', age, siblingGender: 'unknown' })
  }
  if (gender === 'male') {
    return kin({ key: 'brother', vi: 'Anh hoặc em trai', en: 'Brother', age: 'unknown', siblingGender: 'male' })
  }
  if (gender === 'female') {
    return kin({ key: 'sister', vi: 'Chị hoặc em gái', en: 'Sister', age: 'unknown', siblingGender: 'female' })
  }
  return kin({ key: 'sibling', vi: 'Anh chị em', en: 'Sibling', age: 'unknown', siblingGender: 'unknown' })
}

function piblingTerm(ctx, parentId, otherId) {
  const side = genderOf(ctx, parentId)
  const gender = genderOf(ctx, otherId)
  const age = olderFlag(ctx, otherId, parentId)

  if (side === 'male') {
    if (gender === 'male' && age === 'older') {
      return kin({ key: 'bac', honorificVi: 'bác', vi: 'Bác', en: "Father's older brother" })
    }
    if (gender === 'male' && age === 'younger') {
      return kin({ key: 'chu', honorificVi: 'chú', vi: 'Chú', en: "Father's younger brother" })
    }
    if (gender === 'male') {
      return kin({ key: 'paternal-uncle', vi: 'Bác hoặc chú', en: "Father's brother" })
    }
    if (gender === 'female' && age === 'older') {
      return kin({ key: 'bac', honorificVi: 'bác', vi: 'Bác', en: "Father's older sister" })
    }
    if (gender === 'female' && age === 'younger') {
      return kin({ key: 'co', honorificVi: 'cô', vi: 'Cô', en: "Father's younger sister" })
    }
    if (gender === 'female') {
      return kin({ key: 'paternal-aunt', vi: 'Bác hoặc cô', en: "Father's sister" })
    }
  }

  if (side === 'female') {
    if (gender === 'male' && age === 'older') {
      return kin({ key: 'bac', honorificVi: 'bác', vi: 'Bác', en: "Mother's older brother" })
    }
    if (gender === 'male') {
      return kin({ key: 'cau', honorificVi: 'cậu', vi: 'Cậu', en: "Mother's brother" })
    }
    if (gender === 'female' && age === 'older') {
      return kin({ key: 'bac', honorificVi: 'bác', vi: 'Bác', en: "Mother's older sister" })
    }
    if (gender === 'female') {
      return kin({ key: 'di', honorificVi: 'dì', vi: 'Dì', en: "Mother's sister" })
    }
  }

  return kin({ key: 'pibling', vi: 'Anh chị em của cha mẹ', en: "Parent's sibling" })
}

function niblingTerm(gender) {
  if (gender === 'male') return kin({ key: 'nephew', vi: 'Cháu trai', en: 'Nephew' })
  if (gender === 'female') return kin({ key: 'niece', vi: 'Cháu gái', en: 'Niece' })
  return kin({ key: 'nibling', vi: 'Cháu', en: 'Nephew or niece' })
}

function cousinTerm(ctx, egoId, otherId) {
  const gender = genderOf(ctx, otherId)
  const age = olderFlag(ctx, otherId, egoId)
  if (age === 'older' && gender === 'male') {
    return kin({ key: 'cousin', honorificVi: 'anh', vi: 'Anh họ', en: 'Older male cousin' })
  }
  if (age === 'older' && gender === 'female') {
    return kin({ key: 'cousin', honorificVi: 'chị', vi: 'Chị họ', en: 'Older female cousin' })
  }
  if (age === 'younger') return kin({ key: 'cousin', honorificVi: 'em', vi: 'Em họ', en: 'Younger cousin' })
  if (gender === 'male') return kin({ key: 'cousin', vi: 'Anh em họ', en: 'Cousin' })
  if (gender === 'female') return kin({ key: 'cousin', vi: 'Chị em họ', en: 'Cousin' })
  return kin({ key: 'cousin', vi: 'Anh chị em họ', en: 'Cousin' })
}

function greatPiblingTerm(ctx, grandparentId, otherId) {
  const gender = genderOf(ctx, otherId)
  const age = olderFlag(ctx, otherId, grandparentId)
  if (gender === 'female') {
    const vi = age === 'older' ? 'Bà bác' : age === 'younger' ? 'Bà cô' : 'Bà'
    return kin({ key: 'great-aunt', honorificVi: 'bà', vi, en: 'Great-aunt' })
  }
  if (gender === 'male') {
    const vi = age === 'older' ? 'Ông bác' : age === 'younger' ? 'Ông chú' : 'Ông'
    return kin({ key: 'great-uncle', honorificVi: 'ông', vi, en: 'Great-uncle' })
  }
  return kin({ key: 'great-pibling', vi: 'Anh chị em của ông bà', en: "Grandparent's sibling" })
}

/**
 * Parent's cousins on the paternal side: children of a sibling of ego's paternal
 * grandparent (e.g. children of Ông 2 Phấn's brothers). Returns the grandparent
 * they descend from, or null.
 */
function parentCousinVia(ctx, egoId, otherId) {
  for (const otherParent of parentsOf(ctx, otherId)) {
    for (const egoParent of parentsOf(ctx, egoId)) {
      if (genderOf(ctx, egoParent) === 'female') continue
      for (const grandparentId of parentsOf(ctx, egoParent)) {
        if (genderOf(ctx, grandparentId) === 'female') continue
        if (isSibling(ctx, grandparentId, otherParent)) return grandparentId
      }
    }
  }
  return null
}

/** Children of parent's cousins (same generation as ego). */
function parentCousinChildVia(ctx, egoId, otherId) {
  for (const otherParent of parentsOf(ctx, otherId)) {
    if (parentCousinVia(ctx, egoId, otherParent)) return otherParent
  }
  return null
}

function parentCousinTerm(ctx, egoId, otherId) {
  const gender = genderOf(ctx, otherId)
  if (gender === 'female') {
    return kin({ key: 'parent-cousin-aunt', honorificVi: 'cô', vi: 'Cô', en: "Aunt (dad's cousin)" })
  }
  if (gender === 'male') {
    // Bác only when known to be older than ego's father; otherwise Chú.
    for (const egoParent of parentsOf(ctx, egoId)) {
      if (genderOf(ctx, egoParent) === 'female') continue
      if (olderFlag(ctx, otherId, egoParent) === 'older') {
        return kin({ key: 'parent-cousin-uncle', honorificVi: 'bác', vi: 'Bác', en: "Uncle (dad's cousin)" })
      }
    }
    return kin({ key: 'parent-cousin-uncle', honorificVi: 'chú', vi: 'Chú', en: "Uncle (dad's cousin)" })
  }
  return kin({ key: 'parent-cousin', vi: 'Anh chị em họ của ba', en: "Dad's cousin" })
}

function parentCousinChildTerm(ctx, egoId, otherId) {
  const gender = genderOf(ctx, otherId)
  const age = olderFlag(ctx, otherId, egoId)
  if (age === 'older' && gender === 'male') {
    return kin({ key: 'cousin', honorificVi: 'anh', vi: 'Anh họ', en: 'Older male cousin' })
  }
  if (age === 'older' && gender === 'female') {
    return kin({ key: 'cousin', honorificVi: 'chị', vi: 'Chị họ', en: 'Older female cousin' })
  }
  if (age === 'younger') return kin({ key: 'cousin', honorificVi: 'em', vi: 'Em họ', en: 'Younger cousin' })
  return kin({ key: 'cousin', vi: 'Anh/chị/em họ', en: 'Cousin' })
}

function blood(ctx, egoId, otherId) {
  if (!egoId || !otherId || egoId === otherId) return null

  const up = ancestorsOf(ctx, egoId)
  if (up.has(otherId)) {
    const { dist, through } = up.get(otherId)
    const gender = genderOf(ctx, otherId)
    const side = sideOf(ctx, through)
    if (dist === 1) return parentTerm(gender)
    if (dist === 2) return grandTerm(gender, side)
    if (dist === 3) return greatTerm(gender, side)
    return kin({
      key: 'ancestor',
      honorificVi: gender === 'female' ? 'bà' : gender === 'male' ? 'ông' : null,
      vi: 'Tổ tiên',
      en: 'Ancestor',
    })
  }

  const down = ancestorsOf(ctx, otherId)
  if (down.has(egoId)) {
    const gender = genderOf(ctx, otherId)
    const dist = down.get(egoId).dist
    if (dist === 1) return childTerm(gender)
    if (dist === 2) return kin({ key: 'grandchild', vi: 'Cháu', en: 'Grandchild' })
    return kin({ key: 'descendant', vi: 'Cháu', en: 'Descendant' })
  }

  if (isSibling(ctx, egoId, otherId)) return siblingTerm(ctx, egoId, otherId)

  for (const parentId of parentsOf(ctx, egoId)) {
    if (isSibling(ctx, parentId, otherId)) return piblingTerm(ctx, parentId, otherId)
  }

  for (const parentId of parentsOf(ctx, otherId)) {
    if (isSibling(ctx, egoId, parentId)) return niblingTerm(genderOf(ctx, otherId))
  }

  for (const otherParent of parentsOf(ctx, otherId)) {
    for (const egoParent of parentsOf(ctx, egoId)) {
      if (isSibling(ctx, otherParent, egoParent)) return cousinTerm(ctx, egoId, otherId)
    }
  }

  const grandparents = new Set()
  for (const parentId of parentsOf(ctx, egoId)) {
    for (const grandparentId of parentsOf(ctx, parentId)) grandparents.add(grandparentId)
  }
  for (const grandparentId of grandparents) {
    if (isSibling(ctx, grandparentId, otherId)) return greatPiblingTerm(ctx, grandparentId, otherId)
  }

  if (parentCousinVia(ctx, egoId, otherId)) return parentCousinTerm(ctx, egoId, otherId)
  if (parentCousinChildVia(ctx, egoId, otherId)) return parentCousinChildTerm(ctx, egoId, otherId)

  return null
}

function siblingInLaw(ctx, bloodKin, otherId) {
  const gender = genderOf(ctx, otherId)
  const siblingGender = bloodKin.siblingGender
  const age = bloodKin.age
  if (siblingGender === 'male' && gender === 'female') {
    if (age === 'older') return kin({ key: 'chi-dau', vi: 'Chị dâu', en: "Older brother's wife" })
    if (age === 'younger') return kin({ key: 'em-dau', vi: 'Em dâu', en: "Younger brother's wife" })
    return kin({ key: 'sibling-in-law', vi: 'Chị/em dâu', en: "Brother's wife" })
  }
  if (siblingGender === 'female' && gender === 'male') {
    if (age === 'older') return kin({ key: 'anh-re', vi: 'Anh rể', en: "Older sister's husband" })
    if (age === 'younger') return kin({ key: 'em-re', vi: 'Em rể', en: "Younger sister's husband" })
    return kin({ key: 'sibling-in-law', vi: 'Anh/em rể', en: "Sister's husband" })
  }
  return kin({ key: 'sibling-in-law', vi: 'Dâu hoặc rể', en: "Sibling's spouse" })
}

function inLaw(ctx, bloodKin, otherId) {
  const gender = genderOf(ctx, otherId)
  const honorific = bloodKin.honorificVi
  const key = bloodKin.key

  if (key === 'father' && gender === 'female') {
    return kin({ key: 'mother-by-marriage', honorificVi: 'má', vi: 'Má', en: 'Mother' })
  }
  if (key === 'mother' && gender === 'male') {
    return kin({ key: 'father-by-marriage', honorificVi: 'ba', vi: 'Ba', en: 'Father' })
  }
  if (honorific === 'chú' && gender === 'female') {
    return kin({ key: 'thim', honorificVi: 'thím', vi: 'Thím', en: "Uncle's wife" })
  }
  if (honorific === 'cậu' && gender === 'female') {
    return kin({ key: 'mo', honorificVi: 'mợ', vi: 'Mợ', en: "Uncle's wife" })
  }
  if ((honorific === 'cô' || honorific === 'dì') && gender === 'male') {
    return kin({ key: 'duong', honorificVi: 'dượng', vi: 'Dượng', en: "Aunt's husband" })
  }
  if (honorific === 'bác' && gender === 'female') {
    return kin({ key: 'bac', honorificVi: 'bác', vi: 'Bác', en: "Aunt" })
  }
  if (honorific === 'bác' && gender === 'male') {
    return kin({ key: 'duong', honorificVi: 'dượng', vi: 'Dượng', en: "Uncle by marriage" })
  }
  if (honorific === 'ông' && gender === 'female') {
    if (key === 'paternal-grandfather') {
      return kin({ key: 'paternal-grandmother', honorificVi: 'bà', vi: 'Bà nội', en: 'Paternal grandmother' })
    }
    if (key === 'maternal-grandfather') {
      return kin({ key: 'maternal-grandmother', honorificVi: 'bà', vi: 'Bà ngoại', en: 'Maternal grandmother' })
    }
    if (key === 'great-grandfather') {
      return kin({ key: 'great-grandmother', honorificVi: 'bà', vi: 'Bà cố', en: 'Great-grandmother' })
    }
    return kin({ key: 'great-aunt', honorificVi: 'bà', vi: 'Bà', en: 'Great-aunt' })
  }
  if (honorific === 'bà' && gender === 'male') {
    if (key === 'paternal-grandmother') {
      return kin({ key: 'paternal-grandfather', honorificVi: 'ông', vi: 'Ông nội', en: 'Paternal grandfather' })
    }
    return kin({ key: 'great-uncle', honorificVi: 'ông', vi: 'Ông', en: 'Great-uncle' })
  }
  if (key === 'brother' || key === 'sister' || key === 'sibling') return siblingInLaw(ctx, bloodKin, otherId)
  if (key === 'son' || key === 'daughter' || key === 'child') {
    if (gender === 'female') return kin({ key: 'daughter-in-law', vi: 'Con dâu', en: 'Daughter-in-law' })
    if (gender === 'male') return kin({ key: 'son-in-law', vi: 'Con rể', en: 'Son-in-law' })
    return kin({ key: 'child-in-law', vi: 'Dâu hoặc rể', en: "Child's spouse" })
  }
  if (key === 'grandchild') {
    return kin({
      key: 'grandchild-in-law',
      vi: gender === 'male' ? 'Cháu rể' : 'Cháu dâu',
      en: "Grandchild's spouse",
    })
  }
  if (key === 'nephew' || key === 'niece' || key === 'nibling') {
    return kin({ key: 'nibling-in-law', vi: 'Vợ hoặc chồng của cháu', en: "Niece or nephew's spouse" })
  }
  return kin({ key: 'in-law', vi: 'Họ (kết hôn)', en: 'Relative by marriage' })
}

function affine(ctx, egoId, bloodKin) {
  const egoGender = genderOf(ctx, egoId)
  const whose = egoGender === 'male' ? 'vợ' : egoGender === 'female' ? 'chồng' : 'vợ hoặc chồng'
  if (bloodKin.key === 'father') {
    return kin({ key: 'father-in-law', honorificVi: 'ba', vi: `Ba ${whose}`, en: 'Father-in-law' })
  }
  if (bloodKin.key === 'mother') {
    return kin({ key: 'mother-in-law', honorificVi: 'má', vi: `Má ${whose}`, en: 'Mother-in-law' })
  }
  if (bloodKin.key === 'brother' || bloodKin.siblingGender === 'male') {
    return kin({ key: 'brother-in-law', vi: `Anh em ${whose}`, en: 'Brother-in-law' })
  }
  if (bloodKin.key === 'sister' || bloodKin.siblingGender === 'female') {
    return kin({ key: 'sister-in-law', vi: `Chị em ${whose}`, en: 'Sister-in-law' })
  }
  return kin({ key: 'affine', vi: `Họ bên ${whose}`, en: 'In-law' })
}

function applyHonorific(ctx, personId, result) {
  const person = ctx.byId.get(personId)
  if (!person?.honorific) return result
  if (person.honorific === result.honorificVi) return result
  const gloss = GLOSS[person.honorific]
  if (!gloss) return { ...result, honorificVi: person.honorific }
  return { ...result, honorificVi: person.honorific, vi: gloss.vi, en: gloss.en, key: 'override' }
}

export function describeKin(people, relationships, egoId, otherId) {
  const ctx = build(people, relationships)
  if (!ctx.byId.has(egoId) || !ctx.byId.has(otherId)) {
    return kin({ key: 'unknown', vi: 'Họ', en: 'Relative' })
  }
  if (egoId === otherId) return kin({ key: 'self', vi: 'Tôi', en: 'Me' })
  if (spousesOf(ctx, egoId).includes(otherId)) {
    return applyHonorific(ctx, otherId, spouseTerm(genderOf(ctx, otherId)))
  }

  const direct = blood(ctx, egoId, otherId)
  if (direct) return applyHonorific(ctx, otherId, direct)

  for (const spouseId of spousesOf(ctx, otherId)) {
    if (spouseId === egoId) continue
    const related = blood(ctx, egoId, spouseId)
    if (!related) continue
    const resolved = applyHonorific(ctx, spouseId, related)
    return applyHonorific(ctx, otherId, inLaw(ctx, resolved, otherId))
  }

  for (const spouseId of spousesOf(ctx, egoId)) {
    const related = blood(ctx, spouseId, otherId)
    if (!related) continue
    return applyHonorific(ctx, otherId, affine(ctx, egoId, related))
  }

  return applyHonorific(ctx, otherId, kin({ key: 'relative', vi: 'Họ', en: 'Relative' }))
}
