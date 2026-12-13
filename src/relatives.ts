import type { Relationship } from './types'

export function linksFor(relationships: Relationship[], personId: string) {
  const parentIds: string[] = []
  const childIds: string[] = []
  const spouseIds: string[] = []
  for (const rel of relationships) {
    if (rel.type === 'parent' && rel.b === personId) parentIds.push(rel.a)
    else if (rel.type === 'parent' && rel.a === personId) childIds.push(rel.b)
    else if (rel.type === 'spouse' && rel.a === personId) spouseIds.push(rel.b)
    else if (rel.type === 'spouse' && rel.b === personId) spouseIds.push(rel.a)
  }
  return { parentIds, childIds, spouseIds }
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}
