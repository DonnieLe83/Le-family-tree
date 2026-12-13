declare module '@shared/brand.js' {
  export const brand: {
    name: string
    subtitle: string
    description: string
    themeColor: string
    backgroundColor: string
  }
  export function brandMark(name?: string): string
}

declare module '@shared/kinship.js' {
  export function describeKin(
    people: unknown[],
    relationships: unknown[],
    egoId: string,
    otherId: string,
  ): {
    key: string
    honorificVi: string | null
    vi: string
    en: string
  }
}

declare module '@shared/names.js' {
  export function fullName(person: {
    givenName?: string
    familyName?: string
  }): string
  export function cardTitle(
    person: {
      givenName?: string
      familyName?: string
      birthOrder?: number | null
    },
    kin: { key?: string; honorificVi?: string | null; vi?: string } | null,
    lang?: string,
  ): string
  export function initials(
    person: { givenName?: string; birthOrder?: number | null },
    title: string,
  ): string
  export const HONORIFIC_OPTIONS: string[]
}

declare module '@shared/layout.js' {
  export const CARD_W: number
  export const CARD_H: number
  export function layoutTree(
    people: unknown[],
    relationships: unknown[],
    focusId: string | null,
  ): {
    width: number
    height: number
    lineage: string[]
    cards: Array<{
      personId: string
      x: number
      y: number
      generation: number
      onPath: boolean
      marriedIn: boolean
      anchorId: string
    }>
    lines: Array<{
      kind: 'blood' | 'spouse'
      onPath: boolean
      x1: number
      y1: number
      x2: number
      y2: number
    }>
  }
}

declare module 'virtual:pwa-register' {
  export function registerSW(options?: { immediate?: boolean }): (reloadPage?: boolean) => Promise<void>
}
