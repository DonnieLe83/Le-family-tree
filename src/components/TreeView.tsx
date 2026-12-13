import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react'
import { CARD_H, CARD_W } from '@shared/layout.js'
import { initials } from '@shared/names.js'
import type { CopyKey } from '../i18n'
import { cx } from '../relatives'
import type { Person } from '../types'

type Card = {
  personId: string
  x: number
  y: number
  generation: number
  onPath: boolean
  marriedIn: boolean
  anchorId: string
}

type Line = {
  kind: 'blood' | 'spouse'
  onPath: boolean
  x1: number
  y1: number
  x2: number
  y2: number
}

export type TreeLayout = {
  width: number
  height: number
  lineage: string[]
  cards: Card[]
  lines: Line[]
}

type Label = { title: string; kicker: string }

type Props = {
  people: Person[]
  layout: TreeLayout
  labels: Map<string, Label>
  selectedId: string | null
  focusId: string | null
  t: (key: CopyKey) => string
  lang: 'vi' | 'en'
  onSelect: (id: string) => void
}

const MIN_SCALE = 0.18
const MAX_SCALE = 2.2

function metaLine(person: Person, generation: number, lang: 'vi' | 'en', genWord: string) {
  if (person.birthYear && person.deathYear) return `${person.birthYear}–${person.deathYear}`
  if (person.birthYear) return lang === 'vi' ? `sinh ${person.birthYear}` : `b. ${person.birthYear}`
  if (person.deathYear) return lang === 'vi' ? `mất ${person.deathYear}` : `d. ${person.deathYear}`
  return `${genWord} ${generation}`
}

export function TreeView({ people, layout, labels, selectedId, focusId, t, lang, onSelect }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const cam = useRef({ x: 24, y: 24, scale: 1 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const moved = useRef(0)
  const downOn = useRef<HTMLElement | null>(null)
  const pinch = useRef<{ dist: number; scale: number } | null>(null)
  const framed = useRef<string | null>(null)
  const byId = new Map(people.map((person) => [person.id, person]))

  function apply() {
    const world = worldRef.current
    if (!world) return
    const { x, y, scale } = cam.current
    world.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }

  function centerOn(personId: string | null, scale: number) {
    const viewport = viewportRef.current
    const card = layout.cards.find((item) => item.personId === personId)
    if (!viewport || !card) return
    const row = layout.cards.filter(
      (item) => item.anchorId === card.anchorId && Math.abs(item.y - card.y) < 1,
    )
    const minX = Math.min(...row.map((item) => item.x))
    const maxX = Math.max(...row.map((item) => item.x + CARD_W))
    const coupleFits = (maxX - minX) * scale < viewport.clientWidth - 20
    const midX = coupleFits ? (minX + maxX) / 2 : card.x + CARD_W / 2
    const midY = card.y + CARD_H / 2
    cam.current.scale = scale
    cam.current.x = viewport.clientWidth / 2 - midX * scale
    cam.current.y = viewport.clientHeight * 0.4 - midY * scale
    apply()
  }

  function fitAll() {
    const viewport = viewportRef.current
    if (!viewport || layout.width < 1) return
    const pad = 28
    const scale = Math.max(
      MIN_SCALE,
      Math.min(
        1,
        (viewport.clientWidth - pad) / layout.width,
        (viewport.clientHeight - pad) / layout.height,
      ),
    )
    cam.current.scale = scale
    cam.current.x = (viewport.clientWidth - layout.width * scale) / 2
    cam.current.y = Math.max(12, (viewport.clientHeight - layout.height * scale) / 2)
    apply()
  }

  function zoomAt(factor: number) {
    const viewport = viewportRef.current
    if (!viewport) return
    const mx = viewport.clientWidth / 2
    const my = viewport.clientHeight / 2
    const worldX = (mx - cam.current.x) / cam.current.scale
    const worldY = (my - cam.current.y) / cam.current.scale
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, cam.current.scale * factor))
    cam.current.scale = scale
    cam.current.x = mx - worldX * scale
    cam.current.y = my - worldY * scale
    apply()
  }

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!layout.cards.length || !focusId || !viewport || viewport.clientWidth < 20) return
    if (framed.current === focusId) return
    centerOn(focusId, 1)
    framed.current = focusId
  })

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = viewport.getBoundingClientRect()
      const mx = event.clientX - rect.left
      const my = event.clientY - rect.top
      const worldX = (mx - cam.current.x) / cam.current.scale
      const worldY = (my - cam.current.y) / cam.current.scale
      const factor = event.deltaY < 0 ? 1.08 : 0.92
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, cam.current.scale * factor))
      cam.current.scale = scale
      cam.current.x = mx - worldX * scale
      cam.current.y = my - worldY * scale
      apply()
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', onWheel)
  }, [layout])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (pointers.current.size === 0) {
      moved.current = 0
      downOn.current = event.target as HTMLElement
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    moved.current += Math.hypot(event.clientX - previous.x, event.clientY - previous.y)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...pointers.current.values()]
    if (points.length >= 2) {
      const dist = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
      const midX = (points[0].x + points[1].x) / 2
      const midY = (points[0].y + points[1].y) / 2
      const rect = viewportRef.current!.getBoundingClientRect()
      const mx = midX - rect.left
      const my = midY - rect.top
      if (!pinch.current) pinch.current = { dist, scale: cam.current.scale }
      const worldX = (mx - cam.current.x) / cam.current.scale
      const worldY = (my - cam.current.y) / cam.current.scale
      const scale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, pinch.current.scale * (dist / pinch.current.dist)),
      )
      cam.current.scale = scale
      cam.current.x = mx - worldX * scale
      cam.current.y = my - worldY * scale
      apply()
      return
    }
    cam.current.x += event.clientX - previous.x
    cam.current.y += event.clientY - previous.y
    apply()
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (pointers.current.size === 0 && moved.current < 8) {
      const id = downOn.current?.closest?.('[data-person-id]')?.getAttribute('data-person-id')
      if (id) onSelect(id)
    }
  }

  return (
    <div className="tree-pane">
      <div className="lineage" aria-label={t('treeLabel')}>
        {layout.lineage.map((id, index) => {
          const label = labels.get(id)
          return (
            <span className="lineage-item" key={id}>
              {index > 0 && <span className="chip-sep" aria-hidden="true">›</span>}
              <button
                type="button"
                className={cx('chip', id === focusId && 'on')}
                data-testid={`lineage-${id}`}
                onClick={() => centerOn(id, 1)}
              >
                {label?.title || id}
              </button>
            </span>
          )
        })}
      </div>
      <div
        className="viewport"
        data-testid="tree-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="application"
        aria-label={t('treeLabel')}
      >
        <div className="world" ref={worldRef} style={{ width: layout.width, height: layout.height }}>
          <svg className="links" width={layout.width} height={layout.height} aria-hidden="true">
            {layout.lines.map((line, index) => (
              <g key={`${line.kind}-${index}`}>
                <line
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  className={cx('link', line.kind === 'spouse' && 'spouse', line.onPath && 'path')}
                />
                {line.kind === 'spouse' && (
                  <circle
                    className="knot"
                    cx={(line.x1 + line.x2) / 2}
                    cy={(line.y1 + line.y2) / 2}
                    r="4.5"
                  />
                )}
              </g>
            ))}
          </svg>
          {layout.cards.map((card) => {
            const person = byId.get(card.personId)
            if (!person) return null
            const label = labels.get(card.personId)
            const title = label?.title || person.givenName || person.id
            return (
              <div
                key={card.personId}
                className={cx(
                  'card',
                  card.onPath && 'on-path',
                  card.marriedIn && 'married',
                  person.placeholder && 'placeholder',
                  card.personId === focusId && 'me',
                  card.personId === selectedId && 'selected',
                )}
                style={{ left: card.x, top: card.y, width: CARD_W, height: CARD_H }}
                data-person-id={card.personId}
                data-testid={`card-${card.personId}`}
                role="button"
                tabIndex={0}
                aria-label={`${title}${label?.kicker ? `, ${label.kicker}` : ''}`}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelect(card.personId)
                  }
                }}
              >
                <span className="avatar" data-gender={person.gender}>
                  {person.photo ? <img src={person.photo} alt="" /> : initials(person, title)}
                </span>
                <span className="card-text">
                  {label?.kicker && <span className="kicker">{label.kicker}</span>}
                  <span className="card-title">{title}</span>
                  <span className="meta">{metaLine(person, card.generation, lang, t('gen'))}</span>
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <div className="zoom">
        <button type="button" aria-label={t('zoomIn')} data-testid="zoom-in" onClick={() => zoomAt(1.2)}>
          +
        </button>
        <button type="button" aria-label={t('zoomOut')} data-testid="zoom-out" onClick={() => zoomAt(1 / 1.2)}>
          −
        </button>
        <button type="button" aria-label={t('me')} data-testid="zoom-me" onClick={() => centerOn(focusId, 1)}>
          ⌖
        </button>
        <button type="button" aria-label={t('fit')} data-testid="zoom-fit" onClick={fitAll}>
          ⊡
        </button>
      </div>
    </div>
  )
}
