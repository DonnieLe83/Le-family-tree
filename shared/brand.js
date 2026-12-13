/**
 * The only place the product name is defined.
 * Header, page title, PWA manifest, and icons all read `brand.name`.
 * Change it here, then run `node scripts/make-icons.mjs` to refresh the icon.
 */
export const brand = {
  name: 'Le Family Tree',
  subtitle: 'Gia Phả Họ Lê',
  description: 'Le Family Tree — Gia Phả Họ Lê',
  themeColor: '#f7f5f2',
  backgroundColor: '#f4f1ea',
}

export function brandMark(name = brand.name) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
  return letters || 'LF'
}
