import { useState } from 'react'
import { HONORIFIC_OPTIONS } from '@shared/names.js'
import { HONORIFIC_LABEL, type CopyKey } from '../i18n'
import type { Gender, Person, PersonDraft } from '../types'

type Label = { title: string; kicker: string }

type Props = {
  person: Person | null
  parentIds: string[]
  spouseIds: string[]
  childIds: string[]
  people: Person[]
  labels: Map<string, Label>
  t: (key: CopyKey) => string
  onCancel: () => void
  onSave: (draft: PersonDraft) => Promise<void>
}

type Role = 'parent' | 'spouse' | 'child'

function textNumber(value: number | null) {
  return value == null ? '' : String(value)
}

export function PersonForm({ person, parentIds, spouseIds, childIds, people, labels, t, onCancel, onSave }: Props) {
  const [givenName, setGivenName] = useState(person?.givenName ?? '')
  const [familyName, setFamilyName] = useState(person?.familyName ?? '')
  const [gender, setGender] = useState<Gender>(person?.gender ?? 'unknown')
  const [birthYear, setBirthYear] = useState(textNumber(person?.birthYear ?? null))
  const [deathYear, setDeathYear] = useState(textNumber(person?.deathYear ?? null))
  const [birthOrder, setBirthOrder] = useState(textNumber(person?.birthOrder ?? null))
  const [ageOrder, setAgeOrder] = useState(textNumber(person?.ageOrder ?? null))
  const [displayOrder, setDisplayOrder] = useState(textNumber(person?.displayOrder ?? null))
  const [honorific, setHonorific] = useState(person?.honorific ?? '')
  const [notes, setNotes] = useState(person?.notes ?? '')
  const [placeholder, setPlaceholder] = useState(person?.placeholder ?? false)
  const [photo, setPhoto] = useState<string | null>(person?.photo ?? null)
  const [parents, setParents] = useState(parentIds)
  const [spouses, setSpouses] = useState(spouseIds)
  const [children, setChildren] = useState(childIds)
  const [picker, setPicker] = useState<Role | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function onPhoto(file: File | undefined) {
    if (!file) return
    try {
      setPhoto(await shrinkImage(file))
      setError('')
    } catch {
      setError(t('photoTooBig'))
    }
  }

  async function submit() {
    const parsed = {
      birthYear: parseWhole(birthYear),
      deathYear: parseWhole(deathYear),
      birthOrder: parseWhole(birthOrder),
      ageOrder: parseWhole(ageOrder),
      displayOrder: parseWhole(displayOrder),
    }
    if (Object.values(parsed).some((value) => value === 'bad')) {
      setError(t('badNumber'))
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({
        id: person?.id,
        givenName: givenName.trim(),
        familyName: familyName.trim(),
        gender,
        birthYear: parsed.birthYear as number | null,
        deathYear: parsed.deathYear as number | null,
        birthOrder: parsed.birthOrder as number | null,
        ageOrder: parsed.ageOrder as number | null,
        displayOrder: parsed.displayOrder as number | null,
        honorific: honorific || null,
        notes: notes.trim(),
        placeholder,
        photo,
        parentIds: parents,
        spouseIds: spouses,
        childIds: children,
      })
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(code === 'cycle' ? t('cycleError') : code === 'duplicate' ? t('duplicateError') : code === 'invalid' ? t('invalidError') : t('genericError'))
      setSaving(false)
    }
  }

  const linked = new Set(
    picker === 'parent' ? parents : picker === 'spouse' ? spouses : picker === 'child' ? children : [],
  )
  const choices = people.filter((item) => {
    if (item.id === person?.id || linked.has(item.id)) return false
    if (!query.trim()) return true
    const label = labels.get(item.id)
    const hay = `${label?.title ?? ''} ${item.givenName} ${item.familyName}`.toLocaleLowerCase('vi')
    return hay.includes(query.trim().toLocaleLowerCase('vi'))
  })

  return (
    <div className="sheet">
      <button type="button" className="sheet-backdrop" aria-label={t('close')} onClick={onCancel} />
      <div className="sheet-panel" role="dialog" aria-modal="true" data-testid="person-form">
        <div className="handle" aria-hidden="true" />
        {picker ? (
          <>
            <div className="sheet-head">
              <button type="button" className="text-btn" onClick={() => setPicker(null)}>
                {t('back')}
              </button>
              <h2>{t('pickPerson')}</h2>
            </div>
            <div className="sheet-body">
            <p className="help">{t('pickHelp')}</p>
            <label className="search">
              <span className="sr-only">{t('search')}</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('search')} />
            </label>
            {choices.length === 0 && <p className="muted">{t('noOneToLink')}</p>}
            <ul className="link-list">
              {choices.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="link-row"
                    onClick={() => {
                      const add = (ids: string[]) => (ids.includes(item.id) ? ids : [...ids, item.id])
                      if (picker === 'parent') setParents(add)
                      if (picker === 'spouse') setSpouses(add)
                      if (picker === 'child') setChildren(add)
                      setPicker(null)
                      setQuery('')
                    }}
                  >
                    <span className="row-title">{labels.get(item.id)?.title || item.givenName || item.id}</span>
                  </button>
                </li>
              ))}
            </ul>
            </div>
          </>
        ) : (
          <form
            className="sheet-form"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <div className="sheet-head">
              <h2>{person ? t('editPerson') : t('newPerson')}</h2>
              <button type="button" className="text-btn" onClick={onCancel}>
                {t('cancel')}
              </button>
            </div>
            <div className="sheet-body">
            {error && <p className="form-error">{error}</p>}
            <div className="photo-row">
              <span className="avatar large" data-gender={gender}>
                {photo ? <img src={photo} alt="" /> : (givenName.trim().charAt(0) || '?').toUpperCase()}
              </span>
              <div>
                <label className="btn ghost file-btn">
                  {t('choosePhoto')}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => void onPhoto(event.target.files?.[0])}
                  />
                </label>
                {photo && (
                  <button type="button" className="text-btn" onClick={() => setPhoto(null)}>
                    {t('removePhoto')}
                  </button>
                )}
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                {t('familyName')}
                <input value={familyName} onChange={(event) => setFamilyName(event.target.value)} autoComplete="off" />
              </label>
              <label className="field">
                {t('givenName')}
                <input value={givenName} onChange={(event) => setGivenName(event.target.value)} autoComplete="off" />
              </label>
            </div>
            <fieldset className="field">
              <legend>{t('gender')}</legend>
              <div className="seg">
                {(['male', 'female', 'unknown'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={gender === value}
                    className={gender === value ? 'on' : ''}
                    onClick={() => setGender(value)}
                  >
                    {t(value)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="form-grid">
              <label className="field">
                {t('birthYear')}
                <input inputMode="numeric" value={birthYear} onChange={(event) => setBirthYear(event.target.value)} />
              </label>
              <label className="field">
                {t('deathYear')}
                <input inputMode="numeric" value={deathYear} onChange={(event) => setDeathYear(event.target.value)} />
              </label>
            </div>
            <label className="field">
              {t('birthOrder')}
              <input inputMode="numeric" value={birthOrder} onChange={(event) => setBirthOrder(event.target.value)} />
              <span className="help">{t('birthOrderHelp')}</span>
            </label>
            <label className="field">
              {t('honorific')}
              <select value={honorific} onChange={(event) => setHonorific(event.target.value)}>
                <option value="">{t('honorificAuto')}</option>
                {HONORIFIC_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {t(HONORIFIC_LABEL[option])}
                  </option>
                ))}
              </select>
            </label>
            <details className="advanced">
              <summary>{t('ageOrder')}</summary>
              <label className="field">
                {t('ageOrder')}
                <input inputMode="numeric" value={ageOrder} onChange={(event) => setAgeOrder(event.target.value)} />
                <span className="help">{t('ageOrderHelp')}</span>
              </label>
              <label className="field">
                {t('displayOrder')}
                <input
                  inputMode="numeric"
                  value={displayOrder}
                  onChange={(event) => setDisplayOrder(event.target.value)}
                />
                <span className="help">{t('displayOrderHelp')}</span>
              </label>
            </details>
            <label className="check-row">
              <input
                type="checkbox"
                checked={placeholder}
                onChange={(event) => setPlaceholder(event.target.checked)}
              />
              {t('placeholder')}
            </label>
            <label className="field">
              {t('notes')}
              <textarea rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <h3>{t('relationships')}</h3>
            <LinkEditor
              title={t('parents')}
              ids={parents}
              labels={labels}
              empty={t('none')}
              addLabel={t('linkExisting')}
              removeLabel={t('unlink')}
              onAdd={() => setPicker('parent')}
              onRemove={(id) => setParents(parents.filter((item) => item !== id))}
            />
            <LinkEditor
              title={t('spouses')}
              ids={spouses}
              labels={labels}
              empty={t('none')}
              addLabel={t('linkExisting')}
              removeLabel={t('unlink')}
              onAdd={() => setPicker('spouse')}
              onRemove={(id) => setSpouses(spouses.filter((item) => item !== id))}
            />
            <LinkEditor
              title={t('children')}
              ids={children}
              labels={labels}
              empty={t('none')}
              addLabel={t('linkExisting')}
              removeLabel={t('unlink')}
              onAdd={() => setPicker('child')}
              onRemove={(id) => setChildren(children.filter((item) => item !== id))}
            />
            </div>
            <div className="sheet-actions">
              <button type="submit" className="btn primary" disabled={saving} data-testid="save-person">
                {saving ? t('saving') : t('save')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function LinkEditor({
  title,
  ids,
  labels,
  empty,
  addLabel,
  removeLabel,
  onAdd,
  onRemove,
}: {
  title: string
  ids: string[]
  labels: Map<string, Label>
  empty: string
  addLabel: string
  removeLabel: string
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  return (
    <section className="link-editor">
      <div className="section-row">
        <h3>{title}</h3>
        <button type="button" className="text-btn" onClick={onAdd}>
          {addLabel}
        </button>
      </div>
      {ids.length === 0 && <p className="muted">{empty}</p>}
      <ul className="link-list">
        {ids.map((id) => (
          <li key={id} className="linked">
            <span>{labels.get(id)?.title || id}</span>
            <button type="button" onClick={() => onRemove(id)}>
              {removeLabel}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function parseWhole(value: string): number | null | 'bad' {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!/^\d+$/.test(trimmed)) return 'bad'
  return Number(trimmed)
}

async function shrinkImage(file: File) {
  const bitmap = await createImageBitmap(file)
  const max = 360
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('photo')
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const url = canvas.toDataURL('image/jpeg', 0.82)
  if (url.length > 380_000) throw new Error('photo')
  return url
}
