import { initials } from '@shared/names.js'
import { brand } from '@shared/brand.js'
import type { CopyKey } from '../i18n'
import { cx } from '../relatives'
import type { Person } from '../types'

type Label = { title: string; kicker: string }

type Props = {
  people: Person[]
  lineage: string[]
  labels: Map<string, Label>
  focusId: string | null
  memberCount: number
  generations: number
  t: (key: CopyKey) => string
  onSelect: (id: string) => void
  onOpenTree: () => void
  onOpenPeople: () => void
  onAdd: () => void
}

export function HomeScreen({
  people,
  lineage,
  labels,
  focusId,
  memberCount,
  generations,
  t,
  onSelect,
  onOpenTree,
  onOpenPeople,
  onAdd,
}: Props) {
  const byId = new Map(people.map((person) => [person.id, person]))
  const ancestorId = lineage[0]
  const ancestor = ancestorId ? byId.get(ancestorId) : undefined
  const ancestorLabel = ancestorId ? labels.get(ancestorId) : undefined

  return (
    <div className="home" data-testid="home-screen">
      <p className="home-kicker">{brand.subtitle}</p>
      <h1 className="home-title">{brand.name}</h1>

      {ancestor && ancestorLabel && (
        <button type="button" className="ancestor-card" onClick={() => onSelect(ancestor.id)}>
          <span className="ancestor-label">{t('ancestor')}</span>
          <span className="ancestor-person">
            <span className={cx('avatar')} data-gender={ancestor.gender}>
              {ancestor.photo ? <img src={ancestor.photo} alt="" /> : initials(ancestor, ancestorLabel.title)}
            </span>
            <span className="row-text">
              <span className="row-title">{ancestorLabel.title}</span>
              <span className="row-kicker">{ancestorLabel.kicker || t('gen') + ' 1'}</span>
            </span>
          </span>
        </button>
      )}

      <div className="stat-row">
        <button type="button" className="stat" onClick={onOpenPeople}>
          <strong>{memberCount}</strong>
          <span>{t('members')}</span>
        </button>
        <button type="button" className="stat" onClick={onOpenTree}>
          <strong>{generations}</strong>
          <span>{t('genCount')}</span>
        </button>
      </div>

      <section className="line-card">
        <h2>{t('directLine')}</h2>
        <ol className="pedigree">
          {lineage.map((id) => {
            const person = byId.get(id)
            const label = labels.get(id)
            if (!person || !label) return null
            return (
              <li key={id}>
                <button type="button" onClick={() => onSelect(id)}>
                  <span className={cx('avatar', 'small')} data-gender={person.gender}>
                    {person.photo ? <img src={person.photo} alt="" /> : initials(person, label.title)}
                  </span>
                  <span className="row-text">
                    <span className="row-title">{label.title}</span>
                    {label.kicker && id !== focusId && <span className="row-kicker">{label.kicker}</span>}
                  </span>
                  {id === focusId && <span className="me-pill">{t('me')}</span>}
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      <button type="button" className="btn primary home-cta" onClick={onOpenTree}>
        {t('openTree')}
      </button>
      <button type="button" className="btn ghost home-cta" onClick={onAdd}>
        {t('add')}
      </button>
    </div>
  )
}
