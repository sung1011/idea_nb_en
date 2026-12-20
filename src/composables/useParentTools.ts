import { computed, reactive, ref } from 'vue'
import { PROGRESS_STORAGE_KEY } from './progressStore'
import { mirrorToIdb } from './useSafeStorage'

const PARENT_STORAGE_KEY = 'starWords.parent.v1'

export type WordStat = {
  misses: number
  hits: number
  streak: number
  updatedAt: number
}

type ParentPersist = {
  restLimitMinutes: 0 | 15 | 25
  wordStats: Record<string, WordStat>
  weakBonusDate?: string
}

function readParentPersist(): ParentPersist {
  try {
    const raw = localStorage.getItem(PARENT_STORAGE_KEY)
    if (!raw) return { restLimitMinutes: 0, wordStats: {}, weakBonusDate: '' }
    const parsed = JSON.parse(raw) as Partial<ParentPersist>
    const limit = parsed.restLimitMinutes === 15 || parsed.restLimitMinutes === 25 ? parsed.restLimitMinutes : 0
    const stats: Record<string, WordStat> = {}
    if (parsed.wordStats && typeof parsed.wordStats === 'object') {
      for (const [k, v] of Object.entries(parsed.wordStats)) {
        if (!v || typeof v !== 'object') continue
        const key = k.trim().toLowerCase()
        if (!key) continue
        stats[key] = {
          misses: Math.max(0, Math.floor(Number(v.misses) || 0)),
          hits: Math.max(0, Math.floor(Number(v.hits) || 0)),
          streak: Math.max(0, Math.floor(Number(v.streak) || 0)),
          updatedAt: Number(v.updatedAt) || 0,
        }
      }
    }
    const weakBonusDate = typeof parsed.weakBonusDate === 'string' ? parsed.weakBonusDate : ''
    return { restLimitMinutes: limit, wordStats: stats, weakBonusDate }
  } catch {
    return { restLimitMinutes: 0, wordStats: {}, weakBonusDate: '' }
  }
}

export const parentState = reactive<ParentPersist>(
  typeof localStorage !== 'undefined' ? readParentPersist() : { restLimitMinutes: 0, wordStats: {}, weakBonusDate: '' },
)

function saveParentPersist() {
  if (typeof localStorage === 'undefined') return
  try {
    const raw = JSON.stringify(parentState)
    localStorage.setItem(PARENT_STORAGE_KEY, raw)
    void mirrorToIdb(PARENT_STORAGE_KEY, raw)
  } catch {
    /* ignore storage quota */
  }
}

export function claimDailyWeakReviewBonus(today: string): boolean {
  if (parentState.weakBonusDate === today) return false
  parentState.weakBonusDate = today
  saveParentPersist()
  return true
}

export function setRestLimitMinutes(minutes: 0 | 15 | 25) {
  parentState.restLimitMinutes = minutes
  if (minutes === 0) activePlaySeconds.value = 0
  saveParentPersist()
}

export function noteWordMiss(rawWord: string | undefined) {
  const word = rawWord?.trim().toLowerCase()
  if (!word || !/^[a-z]+$/.test(word)) return
  const prev = parentState.wordStats[word] ?? { misses: 0, hits: 0, streak: 0, updatedAt: 0 }
  parentState.wordStats[word] = {
    misses: prev.misses + 1,
    hits: prev.hits,
    streak: 0,
    updatedAt: Date.now(),
  }
  saveParentPersist()
}

export function noteWordHit(rawWord: string | undefined) {
  const word = rawWord?.trim().toLowerCase()
  if (!word || !/^[a-z]+$/.test(word)) return
  const prev = parentState.wordStats[word] ?? { misses: 0, hits: 0, streak: 0, updatedAt: 0 }
  parentState.wordStats[word] = {
    misses: prev.misses,
    hits: prev.hits + 1,
    streak: prev.streak + 1,
    updatedAt: Date.now(),
  }
  saveParentPersist()
}

export const topWeakWords = computed(() =>
  Object.entries(parentState.wordStats)
    .filter(([, stat]) => stat.misses > 0 && stat.streak < 3)
    .sort((a, b) => b[1].misses - a[1].misses || b[1].updatedAt - a[1].updatedAt)
    .slice(0, 6)
    .map(([word, stat]) => ({ word, misses: stat.misses })),
)

/** Sort lesson review words so previously missed words are practiced first. */
export function prioritizeWeakWords(words: string[]): string[] {
  return [...words].sort((a, b) => {
    const sa = parentState.wordStats[a.toLowerCase()]
    const sb = parentState.wordStats[b.toLowerCase()]
    const scoreA = sa && sa.streak < 3 ? sa.misses * 10 - sa.streak : 0
    const scoreB = sb && sb.streak < 3 ? sb.misses * 10 - sb.streak : 0
    return scoreB - scoreA
  })
}

// Healthy Screen-Time Session Timer
const activePlaySeconds = ref(0)
const currentPath = ref('/')
let timerStarted = false

const SAFE_CURTAIN_PATHS = new Set(['/', '/animal-island', '/day-complete', '/collection', '/sticker-album', '/word-atlas', '/sentence-atlas'])

export const restCurtainVisible = computed(() => {
  if (parentState.restLimitMinutes <= 0) return false
  if (activePlaySeconds.value < parentState.restLimitMinutes * 60) return false
  return SAFE_CURTAIN_PATHS.has(currentPath.value)
})

export function noteRouteForScreenTime(path: string) {
  currentPath.value = path
}

export function startScreenTimeTracker() {
  if (timerStarted || typeof window === 'undefined') return
  timerStarted = true
  window.setInterval(() => {
    if (document.visibilityState === 'hidden') return
    if (parentState.restLimitMinutes <= 0) return
    activePlaySeconds.value += 5
  }, 5000)
}

export function snoozeRestCurtain() {
  activePlaySeconds.value = 0
}

// Parent Gate Multiplication Challenge
export type ParentChallenge = {
  prompt: string
  answer: number
  options: number[]
}

export function makeParentChallenge(random: () => number = Math.random): ParentChallenge {
  const a = 3 + Math.floor(random() * 6) // 3..8
  const b = 4 + Math.floor(random() * 6) // 4..9
  const answer = a * b
  const distractors = new Set<number>()
  const deltas = [-a, a, -2, 2, b, -3, 4]
  for (const d of deltas) {
    const cand = answer + d
    if (cand > 6 && cand !== answer) distractors.add(cand)
    if (distractors.size >= 3) break
  }
  const all = [answer, ...Array.from(distractors).slice(0, 3)]
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return {
    prompt: `${a} × ${b} = ?`,
    answer,
    options: all,
  }
}

// Cross-Device Save Backup Code (UTF-8 Base64url with SW2B: prefix)
function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  const binary = atob(padded + '='.repeat(padLen))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export function exportSaveBackupCode(rawProgressJson?: string | null): string {
  const progressRaw = rawProgressJson ?? (typeof localStorage !== 'undefined' ? localStorage.getItem(PROGRESS_STORAGE_KEY) : null) ?? '{}'
  const payload = JSON.stringify({
    k: 'starWords.backup.v1',
    p: JSON.parse(progressRaw),
    w: parentState.wordStats,
    r: parentState.restLimitMinutes,
  })
  return `SW2B:${toBase64Url(payload)}`
}

export function parseSaveBackupCode(code: string): { progressJson: string; parent: ParentPersist } | null {
  const trimmed = code.trim()
  if (!trimmed.startsWith('SW2B:')) return null
  try {
    const json = fromBase64Url(trimmed.slice(5))
    const parsed = JSON.parse(json) as {
      k?: string
      p?: unknown
      w?: Record<string, WordStat>
      r?: number
    }
    if (parsed.k !== 'starWords.backup.v1' || !parsed.p || typeof parsed.p !== 'object') return null
    const limit = parsed.r === 15 || parsed.r === 25 ? parsed.r : 0
    return {
      progressJson: JSON.stringify(parsed.p),
      parent: {
        restLimitMinutes: limit,
        wordStats: parsed.w && typeof parsed.w === 'object' ? parsed.w : {},
      },
    }
  } catch {
    return null
  }
}

export function applySaveBackupCode(code: string): boolean {
  const unpacked = parseSaveBackupCode(code)
  if (!unpacked || typeof localStorage === 'undefined') return false
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, unpacked.progressJson)
    localStorage.setItem(PARENT_STORAGE_KEY, JSON.stringify(unpacked.parent))
    return true
  } catch {
    return false
  }
}
