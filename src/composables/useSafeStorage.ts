import { computed, reactive } from 'vue'

export const PROFILES_STORAGE_KEY = 'starWords.profiles.v1'
const PROGRESS_KEY = 'starWords.v2'
const PARENT_KEY = 'starWords.parent.v1'

const IDB_NAME = 'starWordsSafeDB'
const IDB_STORE = 'kv'

export const PROFILE_AVATARS = ['🐰', '🐼', '🦊', '🐻', '🐸', '🐥'] as const

export type ChildProfile = {
  id: string
  name: string
  avatar: string
  progressJson: string
  parentJson: string
  updatedAt: number
}

type ProfilesPersist = {
  activeId: string
  list: ChildProfile[]
}

let dbPromise: Promise<IDBDatabase | null> | null = null

function openSafeDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1)
        req.onupgradeneeded = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE)
          }
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
  }
  return dbPromise
}

export async function mirrorToIdb(key: string, value: string): Promise<void> {
  const db = await openSafeDb()
  if (!db) return
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(value, key)
  } catch {
    /* ignore private browsing restrictions */
  }
}

async function readFromIdb(key: string): Promise<string | null> {
  const db = await openSafeDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(key)
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

/**
 * Request persistent storage quota & recover from IndexedDB if iOS WebView evicted localStorage.
 */
export async function initStorageProtection(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false
  try {
    if (navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => false)
    }
  } catch {
    /* ignore */
  }

  const hasLocalProgress = Boolean(localStorage.getItem(PROGRESS_KEY))
  if (!hasLocalProgress) {
    const [savedProgress, savedParent, savedProfiles] = await Promise.all([
      readFromIdb(PROGRESS_KEY),
      readFromIdb(PARENT_KEY),
      readFromIdb(PROFILES_STORAGE_KEY),
    ])
    if (savedProgress) {
      try {
        localStorage.setItem(PROGRESS_KEY, savedProgress)
        if (savedParent) localStorage.setItem(PARENT_KEY, savedParent)
        if (savedProfiles) localStorage.setItem(PROFILES_STORAGE_KEY, savedProfiles)
        return true
      } catch {
        return false
      }
    }
  } else {
    // Seed IndexedDB mirror with existing localStorage data
    const curProgress = localStorage.getItem(PROGRESS_KEY)
    const curParent = localStorage.getItem(PARENT_KEY)
    if (curProgress) void mirrorToIdb(PROGRESS_KEY, curProgress)
    if (curParent) void mirrorToIdb(PARENT_KEY, curParent)
  }
  return false
}

function defaultProfilesState(): ProfilesPersist {
  const curProgress = (typeof localStorage !== 'undefined' ? localStorage.getItem(PROGRESS_KEY) : null) ?? ''
  const curParent = (typeof localStorage !== 'undefined' ? localStorage.getItem(PARENT_KEY) : null) ?? ''
  return {
    activeId: 'p1',
    list: [
      {
        id: 'p1',
        name: '大宝',
        avatar: '🐰',
        progressJson: curProgress,
        parentJson: curParent,
        updatedAt: Date.now(),
      },
    ],
  }
}

function readProfilesPersist(): ProfilesPersist {
  if (typeof localStorage === 'undefined') return defaultProfilesState()
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY)
    if (!raw) return defaultProfilesState()
    const parsed = JSON.parse(raw) as Partial<ProfilesPersist>
    if (!Array.isArray(parsed.list) || !parsed.list.length) return defaultProfilesState()
    const list: ChildProfile[] = parsed.list
      .filter((item): item is ChildProfile => Boolean(item && typeof item.id === 'string'))
      .slice(0, 3)
      .map((item, idx) => ({
        id: item.id,
        name: (typeof item.name === 'string' && item.name.trim()) || `宝贝${idx + 1}`,
        avatar: (typeof item.avatar === 'string' && item.avatar) || PROFILE_AVATARS[idx % PROFILE_AVATARS.length],
        progressJson: typeof item.progressJson === 'string' ? item.progressJson : '',
        parentJson: typeof item.parentJson === 'string' ? item.parentJson : '',
        updatedAt: Number(item.updatedAt) || Date.now(),
      }))
    if (!list.length) return defaultProfilesState()
    const activeId = list.some((p) => p.id === parsed.activeId) ? (parsed.activeId as string) : list[0].id
    return { activeId, list }
  } catch {
    return defaultProfilesState()
  }
}

export const profilesState = reactive<ProfilesPersist>(readProfilesPersist())

export const activeProfile = computed(
  () => profilesState.list.find((p) => p.id === profilesState.activeId) ?? profilesState.list[0],
)

function saveProfilesPersist() {
  if (typeof localStorage === 'undefined') return
  try {
    const raw = JSON.stringify(profilesState)
    localStorage.setItem(PROFILES_STORAGE_KEY, raw)
    void mirrorToIdb(PROFILES_STORAGE_KEY, raw)
  } catch {
    /* ignore */
  }
}

export function syncActiveProfileSnapshot(): void {
  if (typeof localStorage === 'undefined') return
  const current = profilesState.list.find((p) => p.id === profilesState.activeId)
  if (!current) return
  current.progressJson = localStorage.getItem(PROGRESS_KEY) ?? ''
  current.parentJson = localStorage.getItem(PARENT_KEY) ?? ''
  current.updatedAt = Date.now()
  saveProfilesPersist()
}

export function createChildProfile(name?: string, avatar?: string): ChildProfile | null {
  if (profilesState.list.length >= 3) return null
  syncActiveProfileSnapshot()
  const idx = profilesState.list.length
  const defaultNames = ['大宝', '二宝', '三宝']
  const id = `p${Date.now().toString(36)}`
  const next: ChildProfile = {
    id,
    name: name?.trim() || defaultNames[idx] || `宝贝${idx + 1}`,
    avatar: avatar || PROFILE_AVATARS[idx % PROFILE_AVATARS.length],
    progressJson: '',
    parentJson: '',
    updatedAt: Date.now(),
  }
  profilesState.list.push(next)
  saveProfilesPersist()
  return next
}

export function updateChildProfileMeta(id: string, patch: { name?: string; avatar?: string }): void {
  const row = profilesState.list.find((p) => p.id === id)
  if (!row) return
  if (patch.name?.trim()) row.name = patch.name.trim().slice(0, 8)
  if (patch.avatar) row.avatar = patch.avatar
  saveProfilesPersist()
}

export function switchChildProfile(targetId: string): boolean {
  if (typeof localStorage === 'undefined') return false
  if (targetId === profilesState.activeId) return false
  const target = profilesState.list.find((p) => p.id === targetId)
  if (!target) return false

  // Snapshot active child's latest progress before switching
  syncActiveProfileSnapshot()

  profilesState.activeId = target.id
  try {
    if (target.progressJson) {
      localStorage.setItem(PROGRESS_KEY, target.progressJson)
      void mirrorToIdb(PROGRESS_KEY, target.progressJson)
    } else {
      localStorage.removeItem(PROGRESS_KEY)
      void mirrorToIdb(PROGRESS_KEY, '')
    }

    if (target.parentJson) {
      localStorage.setItem(PARENT_KEY, target.parentJson)
      void mirrorToIdb(PARENT_KEY, target.parentJson)
    } else {
      localStorage.removeItem(PARENT_KEY)
      void mirrorToIdb(PARENT_KEY, '')
    }
    saveProfilesPersist()
    return true
  } catch {
    return false
  }
}
