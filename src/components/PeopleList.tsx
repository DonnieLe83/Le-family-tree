import { useMemo, useState } from 'react'
import { initials } from '@shared/names.js'
import type { CopyKey } from '../i18n'
import { cx } from '../relatives'
import type { Person } from '../types'
import type { TreeLayout } from './TreeView'

type Label = { title: string; kicker: string }

type Props = {
  people: Person[]
  layout: TreeLayout
  labels: Map<string, Label>
  focusId: string | null
  t: (key: CopyKey) => string
  onSelect: (id: string) => void
  variant?: 'browse' | 'search'
}

export function PeopleList({ people, layout, labels, focusId, t, onSelect, variant = 'browse' }: Props) {
  const [query, setQuery] = useState('')
  const byId = useMemo(() => new Map(people.map((person) => [person.id, person])), [people])
  const needle = query.trim().toLocaleLowerCase('vi')

  const groups = new Map<number, string[]>()
  for (const card of layout.cards) {
    const person = byId.get(card.personId)
    const label = labels.get(card.personId)
    if (!person || !label) continue
    if (variant === 'search' && !needle) continue
    if (needle) {
      const hay = `${label.title} ${label.kicker} ${person.givenName} ${person.familyName} ${person.notes}`.toLocaleLowerCase(
        'vi',
      )
      if (!hay.includes(needle)) continue
    }
    const list = groups.get(card.generation) ?? []
    list.push(card.personId)
    groups.set(card.generation, list)
  }
  const generations = [...groups.keys()].sort((a, b) => a - b)

  return (
    <div className="list-view" data-testid={variant === 'search' ? 'search-screen' : 'people-list'}>
      <label className="search">
        <span className="sr-only">{t('search')}</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={variant === 'search' ? t('searchLead') : t('search')}
          autoComplete="off"
          autoFocus={variant === 'search'}
          data-testid={variant === 'search' ? 'search-input' : 'people-search'}
        />
      </label>
      {variant === 'search' && !needle && <p className="empty-note">{t('searchLead')}</p>}
      {generations.length === 0 && needle && <p className="empty-note">{t('noResults')}</p>}
      {generations.length === 0 && variant === 'browse' && !needle && <p className="empty-note">{t('empty')}</p>}
      {generations.map((generation) => (
        <section key={generation}>
          <h2 className="group-label">
            {t('gen')} {generation}
          </h2>
          <ul className="person-list">
            {groups.get(generation)!.map((id) => {
              const person = byId.get(id)!
              const label = labels.get(id)!
              return (
                <li key={id}>
                  <button type="button" className="person-row" onClick={() => onSelect(id)}>
                    <span className={cx('avatar', 'small')} data-gender={person.gender}>
                      {person.photo ? <img src={person.photo} alt="" /> : initials(person, label.title)}
                    </span>
                    <span className="row-text">
                      <span className="row-title">{label.title}</span>
                      {label.kicker && <span className="row-kicker">{label.kicker}</span>}
                    </span>
                    {id === focusId && <span className="me-pill">{t('me')}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
