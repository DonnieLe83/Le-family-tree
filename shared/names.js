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
 * Card title in the family's spoken style: "Ông 2 Phấn", "Chú 7", "Chú Khả".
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
