import { useState, useCallback } from 'react'
import type { SavedAgent } from '../types'

const STORAGE_KEY = 'savedAgents'

type StoredAgent = Omit<SavedAgent, 'id'> & { id?: string }

function normalizeAgents(raw: unknown): SavedAgent[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item: StoredAgent) => ({
    id: typeof item.id === 'string' ? item.id : crypto.randomUUID(),
    name: item.name ?? '',
    profileId: item.profileId ?? '',
    skillIds: Array.isArray(item.skillIds) ? item.skillIds : [],
    layerIds: Array.isArray(item.layerIds) ? item.layerIds : [],
    provider: item.provider,
  }))
}

function readAgentsFromStorage(): SavedAgent[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return []
    const normalized = normalizeAgents(JSON.parse(saved))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
    return normalized
  } catch (e) {
    console.error('Failed to parse saved agents', e)
    return []
  }
}

export function useSavedAgents() {
  const [savedAgents, setSavedAgents] = useState<SavedAgent[]>(() => readAgentsFromStorage())

  const persist = useCallback((next: SavedAgent[]) => {
    setSavedAgents(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [])

  const clearAll = useCallback(() => {
    setSavedAgents([])
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  const removeAt = useCallback((index: number) => {
    setSavedAgents((prev) => {
      const next = prev.filter((_, i) => i !== index)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const appendAgent = useCallback((agent: SavedAgent) => {
    setSavedAgents((prev) => {
      const next = [...prev, agent]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  return { savedAgents, persist, clearAll, removeAt, appendAgent }
}
