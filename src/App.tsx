import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { brand, brandMark } from '@shared/brand.js'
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
import { HomeScreen } from './components/HomeScreen'
import { PeopleList } from './components/PeopleList'
import { PersonForm } from './components/PersonForm'
import { ProfileSheet } from './components/ProfileSheet'
import { TreeView, type TreeLayout } from './components/TreeView'
import { useI18n, type CopyKey } from './i18n'
import { linksFor } from './relatives'
import type { FamilyState, PersonDraft } from './types'

type Tab = 'home' | 'tree' | 'people' | 'search'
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
  const [tab, setTab] = useState<Tab>('home')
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
    document.title = brand.name
  }, [])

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
      const heading = title.toLocaleLowerCase('vi')
      const kinship = raw.toLocaleLowerCase('vi')
      const kicker = heading === kinship || heading.startsWith(`${kinship} `) ? '' : raw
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
        <div className="seal">{brandMark()}</div>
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
        <div className="seal">{brandMark()}</div>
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
        <button type="button" className="brand" onClick={() => setTab('home')}>
          <div className="seal" aria-hidden="true">{brandMark()}</div>
          <div className="brand-text">
            <p className="brand-name">{brand.name}</p>
            <p className="brand-kicker">{brand.subtitle}</p>
          </div>
        </button>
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
        {tab === 'home' && (
          <HomeScreen
            people={state.people}
            lineage={layout.lineage}
            labels={labels}
            focusId={state.focusPersonId}
            memberCount={state.people.length}
            generations={generations}
            t={t}
            onSelect={setSelectedId}
            onOpenTree={() => setTab('tree')}
            onOpenPeople={() => setTab('people')}
            onAdd={() => setForm({ mode: 'create', parentIds: [], spouseIds: [], childIds: [] })}
          />
        )}
        {tab === 'tree' && (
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
        )}
        {tab === 'people' && (
          <PeopleList
            people={state.people}
            layout={layout}
            labels={labels}
            focusId={state.focusPersonId}
            t={t}
            onSelect={setSelectedId}
          />
        )}
        {tab === 'search' && (
          <PeopleList
            variant="search"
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
        <button type="button" className={tab === 'home' ? 'on' : ''} data-testid="tab-home" onClick={() => setTab('home')}>
          <NavIcon kind="home" />
          {t('home')}
        </button>
        <button type="button" className={tab === 'tree' ? 'on' : ''} data-testid="tab-tree" onClick={() => setTab('tree')}>
          <NavIcon kind="tree" />
          {t('tree')}
        </button>
        <button type="button" className={tab === 'people' ? 'on' : ''} data-testid="tab-people" onClick={() => setTab('people')}>
          <NavIcon kind="people" />
          {t('list')}
        </button>
        <button type="button" className={tab === 'search' ? 'on' : ''} data-testid="tab-search" onClick={() => setTab('search')}>
          <NavIcon kind="search" />
          {t('searchTab')}
        </button>
        <button
          type="button"
          data-testid="add-person"
          aria-label={t('add')}
          onClick={() => setForm({ mode: 'create', parentIds: [], spouseIds: [], childIds: [] })}
        >
          <NavIcon kind="add" />
          {t('addShort')}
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

function NavIcon({ kind }: { kind: 'home' | 'tree' | 'people' | 'search' | 'add' }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      {kind === 'home' && <path {...common} d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />}
      {kind === 'tree' && <path {...common} d="M12 3v5M12 8H7M12 8h5M7 8v4M17 8v4M7 12H4.5M7 12h3M17 12h-2.5M17 12H19.5M4.5 12v5M10 12v5M14.5 12v5M19.5 12v5" />}
      {kind === 'people' && <path {...common} d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16.5 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3.5 19.5v-1.2A3.3 3.3 0 0 1 6.8 15h2.4a3.3 3.3 0 0 1 3.3 3.3v1.2M14 15.2h1.2a3 3 0 0 1 3 3V19.5" />}
      {kind === 'search' && <path {...common} d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-3.5-3.5" />}
      {kind === 'add' && <path {...common} d="M12 5v14M5 12h14" />}
    </svg>
  )
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
}
