import { fullName, initials } from '@shared/names.js'
import type { CopyKey } from '../i18n'
import { cx } from '../relatives'
import type { Person } from '../types'

type Label = { title: string; kicker: string; kinVi: string; kinEn: string }

type Props = {
  person: Person
  label: Label
  generation: number | null
  focusId: string | null
  parentIds: string[]
  spouseIds: string[]
  childIds: string[]
  labels: Map<string, Label>
  people: Person[]
  t: (key: CopyKey) => string
  onClose: () => void
  onOpen: (id: string) => void
  onEdit: () => void
  onAdd: (kind: 'parent' | 'spouse' | 'child') => void
  onFocus: () => void
  onDelete: () => void
}

export function ProfileSheet({
  person,
  label,
  generation,
  focusId,
  parentIds,
  spouseIds,
  childIds,
  labels,
  people,
  t,
  onClose,
  onOpen,
  onEdit,
  onAdd,
  onFocus,
  onDelete,
}: Props) {
  const byId = new Map(people.map((item) => [item.id, item]))
  const legal = fullName(person)
  const showLegal = Boolean(person.givenName && legal && legal !== label.title)

  return (
    <div className="sheet">
      <button type="button" className="sheet-backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="profile-title" data-testid="profile-sheet">
        <div className="handle" aria-hidden="true" />
        <div className="sheet-head">
          <p className="sheet-kicker">{t('gen')} {generation ?? '–'}</p>
          <button type="button" className="text-btn" onClick={onClose}>
            {t('close')}
          </button>
        </div>
        <div className="sheet-body">
        <div className="profile-hero">
          <span className={cx('avatar', 'large', person.id === focusId && 'me')} data-gender={person.gender}>
            {person.photo ? <img src={person.photo} alt="" /> : initials(person, label.title)}
          </span>
          <h2 id="profile-title">{label.title}</h2>
          {showLegal && <p className="full-name">{legal}</p>}
          {!person.givenName && <p className="full-name">{t('nameUnknown')}</p>}
          {label.kinVi &&
            label.title.toLocaleLowerCase('vi') !== label.kinVi.toLocaleLowerCase('vi') &&
            !label.title.toLocaleLowerCase('vi').startsWith(`${label.kinVi.toLocaleLowerCase('vi')} `) && (
              <p className="rel-vi">{label.kinVi}</p>
            )}
          <p className="rel-en">{label.kinEn}</p>
        </div>
        <div className="pills">
          {person.familyName && (
            <span className="pill">
              {t('family')} {person.familyName}
            </span>
          )}
          <span className="pill">{t(person.gender)}</span>
          {person.birthYear != null && (
            <span className="pill">
              {t('born')} {person.birthYear}
            </span>
          )}
          {person.deathYear != null && (
            <span className="pill">
              {t('died')} {person.deathYear}
            </span>
          )}
          {person.placeholder && <span className="pill warn">{t('placeholderBadge')}</span>}
        </div>
        {person.birthOrder != null && (
          <p className="order-note">
            {person.birthOrder === 2
              ? t('eldestNote')
              : t('orderNote').replace('{n}', String(person.birthOrder))}
          </p>
        )}
        <section>
          <h3>{t('notes')}</h3>
          {person.notes ? <p className="notes">{person.notes}</p> : <p className="muted">{t('noNotes')}</p>}
        </section>
        <LinkSection
          title={t('spouses')}
          ids={spouseIds}
          labels={labels}
          byId={byId}
          empty={t('none')}
          onOpen={onOpen}
        />
        <LinkSection
          title={t('parents')}
          ids={parentIds}
          labels={labels}
          byId={byId}
          empty={t('none')}
          onOpen={onOpen}
        />
        <LinkSection
          title={t('children')}
          ids={childIds}
          labels={labels}
          byId={byId}
          empty={t('none')}
          onOpen={onOpen}
        />
        <div className="add-row">
          <button type="button" className="btn ghost" onClick={() => onAdd('parent')}>
            {t('addParent')}
          </button>
          <button type="button" className="btn ghost" onClick={() => onAdd('spouse')}>
            {t('addSpouse')}
          </button>
          <button type="button" className="btn ghost" onClick={() => onAdd('child')}>
            {t('addChild')}
          </button>
        </div>
        </div>
        <div className="sheet-actions">
          {person.id === focusId ? (
            <p className="viewing">{t('viewingFrom')}</p>
          ) : (
            <button type="button" className="btn primary" onClick={onFocus}>
              {t('setMe')}
            </button>
          )}
          <div className="action-row">
            <button type="button" className="btn ghost" data-testid="edit-person" onClick={onEdit}>
              {t('edit')}
            </button>
            <button type="button" className="btn danger" onClick={onDelete}>
              {t('delete')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function LinkSection({
  title,
  ids,
  labels,
  byId,
  empty,
  onOpen,
}: {
  title: string
  ids: string[]
  labels: Map<string, Label>
  byId: Map<string, Person>
  empty: string
  onOpen: (id: string) => void
}) {
  return (
    <section>
      <h3>{title}</h3>
      {ids.length === 0 && <p className="muted">{empty}</p>}
      <ul className="link-list">
        {ids.map((id) => {
          const person = byId.get(id)
          const label = labels.get(id)
          if (!person || !label) return null
          return (
            <li key={id}>
              <button type="button" className="link-row" onClick={() => onOpen(id)}>
                <span className={cx('avatar', 'small')} data-gender={person.gender}>
                  {person.photo ? <img src={person.photo} alt="" /> : initials(person, label.title)}
                </span>
                <span className="row-text">
                  <span className="row-title">{label.title}</span>
                  {label.kicker && <span className="row-kicker">{label.kicker}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
