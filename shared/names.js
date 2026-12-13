/** Display names and Vietnamese calling titles. */

export const HONORIFIC_OPTIONS = [
  'ông',
  'bà',
  'bác',
  'chú',
  'cô',
  'cậu',
  'dì',
  'ba',
  'má',
  'anh',
  'chị',
  'em',
  'thím',
  'mợ',
  'dượng',
]

const CALLING = new Set(HONORIFIC_OPTIONS)
const SIBLING = new Set(['anh', 'chị', 'em'])

/** Southern sibling calling: thứ 2 is Hai, thứ 3 is Ba, thứ 4 is Tư, … */
const ORDER_WORD = {
  2: 'Hai',
  3: 'Ba',
  4: 'Tư',
  5: 'Năm',
  6: 'Sáu',
  7: 'Bảy',
  8: 'Tám',
  9: 'Chín',
  10: 'Mười',
  11: 'Mười một',
}

export function fullName(person) {
  const family = (person?.familyName || '').trim()
  const given = (person?.givenName || '').trim()
  if (family && given) return `${family} ${given}`
  return given || family || ''
}

function cap(value) {
  if (!value) return ''
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/**
 * Card title in the family's spoken style: "Ông 2 Phấn", "Chú 7", "Anh Hai Tuấn".
 * Siblings use the southern number-word (Hai, Ba, Tư, Năm). Other generations keep the digit.
 * The title stays Vietnamese in both UI languages; the subtitle carries the translation.
 */
export function cardTitle(person, kin, lang = 'vi') {
  if (!person) return lang === 'vi' ? 'Chưa rõ tên' : 'Name unknown'
  if (kin?.key === 'self') {
    return fullName(person) || (lang === 'vi' ? 'Tôi' : 'Me')
  }

  const honorific = kin?.honorificVi || null
  const order = person.birthOrder
  const given = (person.givenName || '').trim()
  const spoken = honorific ? cap(honorific) : ''
  const siblingWord = SIBLING.has(honorific) ? ORDER_WORD[order] : null

  if (siblingWord && given) return `${spoken} ${siblingWord} ${given}`
  if (siblingWord) return `${spoken} ${siblingWord}`
  if (honorific && order != null && given) return `${spoken} ${order} ${given}`
  if (honorific && order != null) return `${spoken} ${order}`
  if (honorific && given && CALLING.has(honorific)) return `${spoken} ${given}`
  if (given) return fullName(person)
  if (honorific && kin?.vi) return cap(kin.vi)
  if (honorific) return spoken
  return lang === 'vi' ? 'Chưa rõ tên' : 'Name unknown'
}

export function initials(person, title) {
  const given = (person?.givenName || '').trim()
  if (given) {
    const parts = given.split(/\s+/)
    return parts[parts.length - 1].charAt(0).toUpperCase()
  }
  if (person?.birthOrder != null) return String(person.birthOrder)
  const cleaned = (title || '').replace(
    /^(Ông|Bà|Bác|Chú|Cô|Cậu|Dì|Ba|Má|Anh|Chị|Em|Thím|Mợ|Dượng)\s+/u,
    '',
  )
  const ch = cleaned.trim().charAt(0)
  return ch ? ch.toUpperCase() : '?'
}
