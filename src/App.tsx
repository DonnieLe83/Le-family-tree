import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { describeKin } from '@shared/kinship.js'
import { cardTitle } from '@shared/names.js'
import { layoutTree } from '@shared/layout.js'
import {
  deletePerson,
  exportState,
  getState,
  importState,
  resetState,
  savePerson,
  setFocus,
} from './api'
import { PeopleList } from './components/PeopleList'
import { PersonForm } from './components/PersonForm'
import { ProfileSheet } from './components/ProfileSheet'
import { TreeView, type TreeLayout } from './components/TreeView'
import { useI18n, type CopyKey } from './i18n'
import { linksFor } from './relatives'
import type { FamilyState, PersonDraft } from './types'

type Tab = 'tree' | 'list'
type FormState =
  | { mode: 'create'; parentIds: string[]; spouseIds: string[]; childIds: string[] }
  | { mode: 'edit'; id: string }
type ConfirmState = {
  title: string
  body: string
  ok: string
  danger?: boolean
  action: () => Promise<void>
}
type Label = { title: string; kicker: string; kinVi: string; kinEn: string }

const HINT_KEY = 'le-giapha-hint'

function errorCopy(code: string | undefined, t: (key: CopyKey) => string) {
  if (code === 'cycle') return t('cycleError')
  if (code === 'duplicate') return t('duplicateError')
  if (code === 'invalid') return t('invalidError')
  return t('genericError')
}

export function App() {
  const { lang, setLang, t, assumptions } = useI18n()
  const [state, setState] = useState<FamilyState | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [tab, setTab] = useState<Tab>('tree')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [more, setMore] = useState<'menu' | 'assumptions' | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [banner, setBanner] = useState('')
  const [hint, setHint] = useState(() => localStorage.getItem(HINT_KEY) !== 'off')
  const [canInstall, setCanInstall] = useState(false)
  const installEvent = useRef<BeforeInstallPromptEvent | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    try {
      setState(await getState())
      setLoadError(false)
    } catch {
      setLoadError(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      installEvent.current = event as BeforeInstallPromptEvent
      setCanInstall(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (confirm) setConfirm(null)
      else if (form) setForm(null)
      else if (more) setMore(null)
      else if (selectedId) setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirm, form, more, selectedId])

  const layout = useMemo(() => {
    if (!state) return null
    return layoutTree(state.people, state.relationships, state.focusPersonId) as TreeLayout
  }, [state])

  const labels = useMemo(() => {
    const map = new Map<string, Label>()
    if (!state) return map
    const ego = state.focusPersonId
    for (const person of state.people) {
      const kin = ego
        ? describeKin(state.people, state.relationships, ego, person.id)
        : { key: 'relative', honorificVi: null, vi: 'Họ', en: 'Relative' }
      const title = cardTitle(person, kin, lang)
      const raw = lang === 'vi' ? kin.vi : kin.en
      const kicker = raw.toLocaleLowerCase('vi') === title.toLocaleLowerCase('vi') ? '' : raw
      map.set(person.id, { title, kicker, kinVi: kin.vi, kinEn: kin.en })
    }
    return map
  }, [state, lang])

  const generations = layout ? Math.max(0, ...layout.cards.map((card) => card.generation)) : 0
  const selected = state?.people.find((person) => person.id === selectedId) ?? null
  const selectedLinks = state && selected ? linksFor(state.relationships, selected.id) : null

  async function onSave(draft: PersonDraft) {
    const saved = await savePerson(draft)
    setState(saved)
    setSelectedId(saved.savedId)
    setForm(null)
    setTab('tree')
  }

  function askDelete(id: string) {
    setConfirm({
      title: t('confirmDeleteTitle'),
      body: t('confirmDeleteBody'),
      ok: t('deleteOk'),
      danger: true,
      action: async () => {
        setState(await deletePerson(id))
        setSelectedId(null)
        setConfirm(null)
      },
    })
  }

  async function makeFocus(id: string) {
    const result = await setFocus(id)
    setState((current) => (current ? { ...current, focusPersonId: result.focusPersonId } : current))
  }

  function downloadExport(data: unknown) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'gia-pha-le.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loadError && !state) {
    return (
      <div className="gate">
        <div className="seal">Lê</div>
        <p>{t('loadError')}</p>
        <button type="button" className="btn primary" onClick={() => void load()}>
          {t('retry')}
        </button>
      </div>
    )
  }

  if (!state || !layout) {
    return (
      <div className="gate">
        <div className="seal">Lê</div>
        <p>{t('loading')}</p>
      </div>
    )
  }

  const formLinks =
    form?.mode === 'edit'
      ? linksFor(state.relationships, form.id)
      : {
          parentIds: form?.parentIds ?? [],
          spouseIds: form?.spouseIds ?? [],
          childIds: form?.childIds ?? [],
        }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="seal" aria-hidden="true">Lê</div>
          <div className="brand-text">
            <p className="brand-kicker">{t('brandKicker')}</p>
            <h1>{t('brandTitle')}</h1>
            <p className="stats">
              {state.people.length} {t('peopleCount')} · {generations} {t('genCount')}
            </p>
          </div>
        </div>
        <div className="header-actions">
          <div className="lang" role="group" aria-label={t('language')}>
            <button type="button" className={lang === 'vi' ? 'on' : ''} onClick={() => setLang('vi')}>
              VI
            </button>
            <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
              EN
            </button>
          </div>
          <button type="button" className="icon-btn" aria-label={t('menu')} data-testid="open-more" onClick={() => setMore('menu')}>
            ···
          </button>
        </div>
      </header>
      {banner && <p className="banner">{banner}</p>}
      <main className="main">
        {tab === 'tree' ? (
          <>
            {hint && (
              <div className="hint">
                <p>{t('hint')}</p>
                <button
                  type="button"
                  aria-label={t('dismiss')}
                  onClick={() => {
                    localStorage.setItem(HINT_KEY, 'off')
                    setHint(false)
                  }}
                >
                  ×
                </button>
              </div>
            )}
            <TreeView
              people={state.people}
              layout={layout}
              labels={labels}
              selectedId={selectedId}
              focusId={state.focusPersonId}
              t={t}
              lang={lang}
              onSelect={setSelectedId}
            />
          </>
        ) : (
          <PeopleList
            people={state.people}
            layout={layout}
            labels={labels}
            focusId={state.focusPersonId}
            t={t}
            onSelect={setSelectedId}
          />
        )}
      </main>
      <nav className="nav">
        <button type="button" className={tab === 'tree' ? 'on' : ''} onClick={() => setTab('tree')}>
          <NavIcon tree />
          {t('tree')}
        </button>
        <button
          type="button"
          className="add-btn"
          data-testid="add-person"
          aria-label={t('add')}
          onClick={() => setForm({ mode: 'create', parentIds: [], spouseIds: [], childIds: [] })}
        >
          +
        </button>
        <button type="button" className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>
          <NavIcon />
          {t('list')}
        </button>
      </nav>

      {selected && selectedLinks && !form && (
        <ProfileSheet
          person={selected}
          label={labels.get(selected.id) ?? { title: selected.givenName, kicker: '', kinVi: '', kinEn: '' }}
          generation={layout.cards.find((card) => card.personId === selected.id)?.generation ?? null}
          focusId={state.focusPersonId}
          parentIds={selectedLinks.parentIds}
          spouseIds={selectedLinks.spouseIds}
          childIds={selectedLinks.childIds}
          labels={labels}
          people={state.people}
          t={t}
          onClose={() => setSelectedId(null)}
          onOpen={setSelectedId}
          onEdit={() => setForm({ mode: 'edit', id: selected.id })}
          onAdd={(kind) => {
            if (kind === 'child') setForm({ mode: 'create', parentIds: [selected.id], spouseIds: [], childIds: [] })
            if (kind === 'parent') setForm({ mode: 'create', parentIds: [], spouseIds: [], childIds: [selected.id] })
            if (kind === 'spouse') setForm({ mode: 'create', parentIds: [], spouseIds: [selected.id], childIds: [] })
          }}
          onFocus={() => void makeFocus(selected.id)}
          onDelete={() => askDelete(selected.id)}
        />
      )}

      {form && (
        <PersonForm
          person={form.mode === 'edit' ? (state.people.find((person) => person.id === form.id) ?? null) : null}
          parentIds={formLinks.parentIds}
          spouseIds={formLinks.spouseIds}
          childIds={formLinks.childIds}
          people={state.people}
          labels={labels}
          t={t}
          onCancel={() => setForm(null)}
          onSave={onSave}
        />
      )}

      {more && (
        <div className="sheet">
          <button type="button" className="sheet-backdrop" aria-label={t('close')} onClick={() => setMore(null)} />
          <div className="sheet-panel" role="dialog" aria-modal="true">
            <div className="handle" aria-hidden="true" />
            <div className="sheet-head">
              {more === 'assumptions' ? (
                <button type="button" className="text-btn" onClick={() => setMore('menu')}>
                  {t('back')}
                </button>
              ) : (
                <h2>{t('more')}</h2>
              )}
              <button type="button" className="text-btn" onClick={() => setMore(null)}>
                {t('close')}
              </button>
            </div>
            <div className="sheet-body">
            {more === 'menu' ? (
              <div className="menu-list">
                <button type="button" onClick={() => setMore('assumptions')}>
                  {t('assumptions')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void exportState().then(downloadExport).catch(() => setBanner(t('genericError')))
                  }}
                >
                  {t('exportJson')}
                </button>
                <button type="button" onClick={() => fileRef.current?.click()}>
                  {t('importJson')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirm({
                      title: t('confirmResetTitle'),
                      body: t('confirmResetBody'),
                      ok: t('resetOk'),
                      danger: true,
                      action: async () => {
                        setState(await resetState())
                        setSelectedId(null)
                        setMore(null)
                        setConfirm(null)
                      },
                    })
                  }
                >
                  {t('restore')}
                </button>
                {canInstall ? (
                  <button
                    type="button"
                    onClick={() => {
                      void installEvent.current?.prompt()
                      installEvent.current = null
                      setCanInstall(false)
                    }}
                  >
                    {t('install')}
                  </button>
                ) : (
                  <p className="help">{t('installHelp')}</p>
                )}
              </div>
            ) : (
              <div>
                <h2>{t('assumptions')}</h2>
                <p className="help">{t('assumptionsIntro')}</p>
                <ol className="assumptions">
                  {assumptions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </div>
            )}
            </div>
            <input
              ref={fileRef}
              className="sr-only"
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void file.text().then((text) => {
                  let data: unknown
                  try {
                    data = JSON.parse(text)
                  } catch {
                    setBanner(t('invalidError'))
                    return
                  }
                  setConfirm({
                    title: t('confirmImportTitle'),
                    body: t('confirmImportBody'),
                    ok: t('importOk'),
                    danger: true,
                    action: async () => {
                      try {
                        setState(await importState(data))
                        setSelectedId(null)
                        setMore(null)
                        setBanner('')
                      } catch (error) {
                        setBanner(errorCopy((error as { code?: string }).code, t))
                      }
                      setConfirm(null)
                    },
                  })
                })
              }}
            />
          </div>
        </div>
      )}

      {confirm && (
        <div className="dialog-wrap">
          <div className="dialog" role="alertdialog" aria-modal="true">
            <h2>{confirm.title}</h2>
            <p>{confirm.body}</p>
            <div className="dialog-actions">
              <button type="button" className="btn ghost" onClick={() => setConfirm(null)}>
                {t('cancel')}
              </button>
              <button
                type="button"
                className={confirm.danger ? 'btn danger solid' : 'btn primary'}
                onClick={() => {
                  void confirm.action().catch((error) => {
                    setBanner(errorCopy((error as { code?: string }).code, t))
                    setConfirm(null)
                  })
                }}
              >
                {confirm.ok}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function NavIcon({ tree = false }: { tree?: boolean }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      {tree ? (
        <path
          d="M12 3v5M12 8H6.5M12 8h5.5M6.5 8v4.5M17.5 8v4.5M6.5 12.5H4M6.5 12.5h3M17.5 12.5H16M17.5 12.5H20M4 12.5V17M9.5 12.5V17M16 12.5V17M20 12.5V17"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : (
        <path d="M5 7h14M5 12h14M5 17h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      )}
    </svg>
  )
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
}
