import type { FamilyState, Person, PersonDraft, Relationship, SaveResult } from './types'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const body = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) {
    const error = new Error(body.error || 'error') as Error & { code?: string }
    error.code = body.error || 'error'
    throw error
  }
  return body as T
}

export function getState() {
  return request<FamilyState>('/api/state')
}

export function savePerson(draft: PersonDraft) {
  return request<SaveResult>('/api/save-person', {
    method: 'POST',
    body: JSON.stringify(draft),
  })
}

export function deletePerson(id: string) {
  return request<FamilyState>(`/api/people/${id}`, { method: 'DELETE' })
}

export function setFocus(focusPersonId: string) {
  return request<{ focusPersonId: string }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ focusPersonId }),
  })
}

export function exportState() {
  return request<FamilyState & { exportedAt: string }>('/api/export')
}

export function importState(data: unknown) {
  return request<FamilyState>('/api/import', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function resetState() {
  return request<FamilyState>('/api/reset', { method: 'POST' })
}

export type { Person, Relationship }
