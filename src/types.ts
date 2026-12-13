export type Gender = 'male' | 'female' | 'unknown'

export type Person = {
  id: string
  givenName: string
  familyName: string
  gender: Gender
  birthYear: number | null
  deathYear: number | null
  birthOrder: number | null
  ageOrder: number | null
  displayOrder: number | null
  honorific: string | null
  notes: string
  placeholder: boolean
  photo: string | null
}

export type Relationship = {
  id: string
  type: 'parent' | 'spouse'
  a: string
  b: string
}

export type FamilyState = {
  people: Person[]
  relationships: Relationship[]
  focusPersonId: string | null
}

export type SaveResult = FamilyState & { savedId: string }

export type PersonDraft = {
  id?: string
  givenName: string
  familyName: string
  gender: Gender
  birthYear: number | null
  deathYear: number | null
  birthOrder: number | null
  ageOrder: number | null
  displayOrder: number | null
  honorific: string | null
  notes: string
  placeholder: boolean
  photo: string | null
  parentIds: string[]
  spouseIds: string[]
  childIds: string[]
}
